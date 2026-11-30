package expo.modules.deepwork

import android.os.SystemClock
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.ai.DownloadStatus
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.InferenceMode
import com.google.firebase.ai.InferenceSource
import com.google.firebase.ai.OnDeviceConfig
import com.google.firebase.ai.OnDeviceExtension
import com.google.firebase.ai.OnDeviceModelOption
import com.google.firebase.ai.OnDeviceModelStatus
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.APINotConfiguredException
import com.google.firebase.ai.type.ContentBlockedException
import com.google.firebase.ai.type.FinishReason
import com.google.firebase.ai.type.GenerateObjectResponse
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.InvalidAPIKeyException
import com.google.firebase.ai.type.PermissionMissingException
import com.google.firebase.ai.type.PromptBlockedException
import com.google.firebase.ai.type.PublicPreviewAPI
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.ResponseStoppedException
import com.google.firebase.ai.type.ServiceDisabledException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.Json

internal class DeepWorkError(code: String) : CodedException(code, code, null)

@OptIn(PublicPreviewAPI::class)
class DeepWorkAiModule : Module() {
  private val firebase by lazy { DeepWorkFirebase(requireNotNull(appContext.reactContext).applicationContext) }
  private val workspaceSync by lazy { WorkspaceSync(firebase) }
  private val inferenceLock = Mutex()
  private val downloadLock = Mutex()
  private var warmedModel: String? = null
  @Volatile private var foreground = true

  override fun definition() = ModuleDefinition {
    Name("DeepWorkAi")
    Events("onModelDownload")
    OnActivityEntersBackground { foreground = false }
    OnActivityEntersForeground { foreground = true }
    OnActivityDestroys { foreground = false }

    AsyncFunction("getStatus") Coroutine { -> status() }
    AsyncFunction("refreshConfig") Coroutine { ->
      if (firebase.isConfigured()) firebase.loadConfig()
    }
    AsyncFunction("downloadModel") Coroutine { ->
      if (!downloadLock.tryLock()) return@Coroutine
      try {
        val selected = selectModels().download
        if (selected?.status == OnDeviceModelStatus.DOWNLOADABLE) {
          selected.extension.download().collect { progress ->
            val payload = when (progress) {
              is DownloadStatus.DownloadStarted -> mapOf("status" to "DOWNLOADING", "totalBytes" to progress.bytesToDownload.toDouble())
              is DownloadStatus.DownloadInProgress -> mapOf("status" to "DOWNLOADING", "downloadedBytes" to progress.totalBytesDownloaded.toDouble())
              is DownloadStatus.DownloadCompleted -> mapOf("status" to "AVAILABLE")
              is DownloadStatus.DownloadFailed -> mapOf("status" to "FAILED")
              else -> mapOf("status" to "DOWNLOADING")
            }
            sendEvent("onModelDownload", payload)
          }
        }
      } finally {
        downloadLock.unlock()
      }
    }
    AsyncFunction("warmUp") Coroutine { ->
      inferenceLock.withLock { selectModels().ready?.let { warmUp(it) } }
    }
    AsyncFunction("generate") Coroutine { task: String, prompt: String, mode: String, consent: Boolean ->
      val start = SystemClock.elapsedRealtime()
      try {
        withTimeoutOrNull(25_000) {
          inferenceLock.withLock { generate(task, prompt, mode, consent, start) }
        } ?: throw DeepWorkError("AI_TIMEOUT")
      } catch (error: DeepWorkError) {
        val path = mode.takeIf { it in setOf("HYBRID", "DEVICE", "CLOUD") } ?: "UNKNOWN"
        Log.w("DeepWorkAi", "path=$path code=${error.code} elapsedMs=${SystemClock.elapsedRealtime() - start}")
        throw error
      }
    }
    AsyncFunction("workspaceSyncUid") Coroutine { guest: Boolean -> workspaceSync.uid(guest) }
    AsyncFunction("readWorkspaceSync") Coroutine { guest: Boolean, uid: String ->
      workspaceSync.read(guest, uid)
    }
    AsyncFunction("writeWorkspaceSync") Coroutine { guest: Boolean, uid: String, entries: Map<String, String>, priorTimer: String, takeover: Boolean ->
      workspaceSync.write(guest, uid, entries, priorTimer, takeover)
    }
    AsyncFunction("currentUser") { firebase.currentUser() }
    AsyncFunction("signIn") Coroutine { linkGuest: Boolean ->
      val activity = appContext.currentActivity ?: throw DeepWorkError("AUTH_UNAVAILABLE")
      withContext(Dispatchers.Main) { firebase.signIn(activity, linkGuest) }
    }
    AsyncFunction("signOut") Coroutine { -> firebase.signOut() }
  }

  private fun model(
    mode: InferenceMode,
    option: OnDeviceModelOption,
    cloudModel: String = firebase.settings.cloudModel,
    limitedUseTokens: Boolean = false,
  ): GenerativeModel {
    firebase.app()
    return Firebase.ai(
      backend = GenerativeBackend.googleAI(),
      useLimitedUseAppCheckTokens = limitedUseTokens,
    ).generativeModel(
      modelName = cloudModel,
      generationConfig = generationConfig {
        maxOutputTokens = 2048
        thinkingConfig = thinkingConfig { thinkingLevel = ThinkingLevel.LOW }
      },
      onDeviceConfig = OnDeviceConfig(
        mode = mode,
        modelOption = option,
        maxOutputTokens = 512,
        enableThinking = false,
      ),
    )
  }

  private data class Selection(
    val option: OnDeviceModelOption,
    val extension: OnDeviceExtension,
    val status: OnDeviceModelStatus,
  )

  private data class LocalModels(val ready: Selection?, val download: Selection?) {
    val selected: Selection? get() = ready ?: download
  }

  private suspend fun selectModels(): LocalModels {
    val options = if (firebase.settings.modelOption == "PREVIEW_FAST") {
      listOf(OnDeviceModelOption.PREVIEW_FAST, OnDeviceModelOption.PREVIEW)
    } else {
      listOf(OnDeviceModelOption.PREVIEW, OnDeviceModelOption.PREVIEW_FAST)
    }
    var download: Selection? = null
    var probeFailure: Exception? = null
    var checked = false
    for (option in options) {
      val extension = model(InferenceMode.ONLY_ON_DEVICE, option).onDeviceExtension
        ?: continue
      val state = try {
        extension.checkStatus()
      } catch (error: CancellationException) {
        throw error
      } catch (error: Exception) {
        probeFailure = error
        continue
      }
      checked = true
      val selection = Selection(option, extension, state)
      when (selection.status) {
        OnDeviceModelStatus.AVAILABLE -> return LocalModels(selection, download)
        OnDeviceModelStatus.DOWNLOADABLE, OnDeviceModelStatus.DOWNLOADING -> if (download == null) download = selection
        else -> Unit
      }
    }
    if (!checked && probeFailure != null) throw DeepWorkError(errorCode(probeFailure, InferenceMode.ONLY_ON_DEVICE))
    return LocalModels(null, download)
  }

  private suspend fun OnDeviceExtension.getModelNameSafely(): String? =
    try {
      withTimeoutOrNull(750) { getModelName() }
    } catch (error: CancellationException) {
      throw error
    } catch (_: Exception) {
      null
    }

  private suspend fun status(): Map<String, Any?> {
    val configured = firebase.isConfigured()
    val models = if (configured) probeModels() else null
    val selected = models?.selected
    val download = models?.download
    val config = firebase.settings
    return mapOf(
      "configured" to configured,
      "status" to when (selected?.status) {
        OnDeviceModelStatus.DOWNLOADABLE -> "DOWNLOADABLE"
        OnDeviceModelStatus.DOWNLOADING -> "DOWNLOADING"
        OnDeviceModelStatus.AVAILABLE -> "AVAILABLE"
        else -> if (configured && models == null) "UNKNOWN" else "UNAVAILABLE"
      },
      "modelOption" to selected?.let { optionName(it.option) },
      "modelName" to models?.ready?.extension?.getModelNameSafely(),
      "downloadOption" to download?.let { optionName(it.option) },
      "downloadStatus" to when (download?.status) {
        OnDeviceModelStatus.DOWNLOADABLE -> "DOWNLOADABLE"
        OnDeviceModelStatus.DOWNLOADING -> "DOWNLOADING"
        else -> null
      },
      "online" to firebase.online(),
      "cloudModel" to config.cloudModel,
      "cloudEnabled" to config.cloudEnabled,
      "preferredModelOption" to config.modelOption,
      "retryMax" to config.retryMax,
      "aiSdk" to "18.2.0",
      "onDeviceSdk" to "16.0.0-beta08",
    )
  }

  private suspend fun probeModels(): LocalModels? = try {
    withTimeoutOrNull(3_000) { selectModels() }
  } catch (error: CancellationException) {
    throw error
  } catch (_: Exception) {
    null
  }

  private fun ensureForeground() {
    if (!foreground || appContext.currentActivity == null) throw DeepWorkError("BACKGROUND")
  }

  private fun optionName(option: OnDeviceModelOption): String =
    if (option == OnDeviceModelOption.PREVIEW_FAST) "PREVIEW_FAST" else "PREVIEW"

  private suspend fun warmUp(selected: Selection) {
    val key = optionName(selected.option)
    if (selected.status != OnDeviceModelStatus.AVAILABLE || warmedModel == key) return
    ensureForeground()
    try {
      selected.extension.warmUp()
      warmedModel = key
    } catch (error: CancellationException) {
      throw error
    } catch (_: Exception) {
      // Let generation report any persistent model error.
    }
  }

  private suspend fun generate(
    task: String,
    prompt: String,
    requested: String,
    consent: Boolean,
    start: Long,
  ): Map<String, Any?> {
    ensureForeground()
    firebase.app()
    if (requested !in setOf("HYBRID", "DEVICE", "CLOUD")) throw DeepWorkError("INVALID_REQUEST")
    if (requested != "DEVICE" && !consent) throw DeepWorkError("CLOUD_CONSENT")
    val settings = firebase.settings
    if (requested == "CLOUD" && !settings.cloudEnabled) throw DeepWorkError("CLOUD_DISABLED")
    if (prompt.isBlank() || prompt.length > 50_000) throw DeepWorkError("INVALID_REQUEST")
    val models = if (requested == "CLOUD") null else probeModels()
    val selected = models?.ready
    val mode = when {
      requested == "DEVICE" || !settings.cloudEnabled -> InferenceMode.ONLY_ON_DEVICE
      requested == "CLOUD" || selected == null -> InferenceMode.ONLY_IN_CLOUD
      else -> InferenceMode.PREFER_ON_DEVICE
    }
    if (mode == InferenceMode.ONLY_ON_DEVICE && selected == null) {
      throw DeepWorkError(when (models?.download?.status) {
        OnDeviceModelStatus.DOWNLOADING -> "MODEL_DOWNLOADING"
        OnDeviceModelStatus.DOWNLOADABLE -> if (firebase.online()) "MODEL_DOWNLOAD_REQUIRED" else "MODEL_DOWNLOAD_OFFLINE"
        else -> if (models == null) "MODEL_CHECK_FAILED" else "MODEL_UNAVAILABLE"
      })
    }
    if (mode == InferenceMode.ONLY_IN_CLOUD && !firebase.online()) throw DeepWorkError("OFFLINE")
    val option = selected?.option ?: OnDeviceModelOption.PREVIEW
    var limitedUseTokens = false
    var busyAttempts = 0
    while (true) {
      ensureForeground()
      if (mode != InferenceMode.ONLY_ON_DEVICE && !firebase.settings.cloudEnabled) {
        throw DeepWorkError("CLOUD_DISABLED")
      }
      try {
        val model = model(mode, option, settings.cloudModel, limitedUseTokens)
        val (response, text) = when (task) {
          "coachSuggestions" -> model.generateObject(CoachSuggestions.firebaseAISchema(), prompt).bridgeResult()
          "buildGoal" -> model.generateObject(GoalProposal.firebaseAISchema(), prompt).bridgeResult()
          "findTasks" -> model.generateObject(TaskSuggestions.firebaseAISchema(), prompt).bridgeResult()
          "planDay" -> model.generateObject(DayProposal.firebaseAISchema(), prompt).bridgeResult()
          "reflectHabits" -> model.generateObject(ReflectionSuggestion.firebaseAISchema(), prompt).bridgeResult()
          else -> throw DeepWorkError("INVALID_REQUEST")
        }
        val source = when (response.inferenceSource) {
          InferenceSource.ON_DEVICE -> "ON_DEVICE"
          InferenceSource.IN_CLOUD -> "IN_CLOUD"
          else -> throw DeepWorkError("INVALID_RESPONSE")
        }
        return mapOf(
          "text" to text,
          "inferenceSource" to source,
          "mode" to when (mode) {
            InferenceMode.ONLY_ON_DEVICE -> "ONLY_ON_DEVICE"
            InferenceMode.ONLY_IN_CLOUD -> "ONLY_IN_CLOUD"
            else -> "PREFER_ON_DEVICE"
          },
          "modelOption" to selected?.let { optionName(it.option) },
          "modelName" to when (source) {
            "ON_DEVICE" -> model.onDeviceExtension?.getModelNameSafely()
            else -> response.modelVersion
          },
          "latencyMs" to (SystemClock.elapsedRealtime() - start).toDouble(),
        )
      } catch (error: CancellationException) {
        throw error
      } catch (error: DeepWorkError) {
        throw error
      } catch (error: Exception) {
        val code = errorCode(error, mode)
        Log.w("DeepWorkAi", "mode=$mode stage=generation code=$code sdkError=${error.javaClass.simpleName}")
        if (code == "APP_CHECK" && mode == InferenceMode.ONLY_IN_CLOUD && !limitedUseTokens) {
          // Firebase can reject a session token when replay protection is enforced.
          limitedUseTokens = true
          continue
        }
        if (code != "BUSY" || ++busyAttempts >= settings.retryMax) throw DeepWorkError(code)
        delay(400L shl (busyAttempts - 1))
      }
    }
  }

  private inline fun <reified T : Any> GenerateObjectResponse<T>.bridgeResult(): Pair<com.google.firebase.ai.type.GenerateContentResponse, String> {
    if (response.candidates.firstOrNull()?.finishReason == FinishReason.MAX_TOKENS) {
      throw DeepWorkError("OUTPUT_LIMIT")
    }
    return response to Json.encodeToString(getObject() ?: throw DeepWorkError("INVALID_RESPONSE"))
  }

  private fun errorCode(error: Exception, mode: InferenceMode): String {
    // SDK exception descriptions are inspected here and never returned to JavaScript or logged.
    val causes = generateSequence<Throwable>(error) { it.cause?.takeUnless { cause -> cause === it } }
      .take(6).toList()
    val detail = causes.joinToString(" ") { "${it.javaClass.simpleName} ${it.message.orEmpty()}" }.lowercase()
    return when {
      "quota" in detail && ("battery" in detail || mode == InferenceMode.ONLY_ON_DEVICE) -> "DEVICE_QUOTA"
      "app check" in detail || "appcheck" in detail || "attestation" in detail -> "APP_CHECK"
      causes.any { it is RequestTimeoutException } -> "AI_TIMEOUT"
      causes.any { it is PromptBlockedException || it is ContentBlockedException } -> "INPUT_BLOCKED"
      causes.filterIsInstance<ResponseStoppedException>()
        .any { it.response.candidates.firstOrNull()?.finishReason == FinishReason.MAX_TOKENS } -> "OUTPUT_LIMIT"
      causes.any { it is QuotaExceededException } || "resource_exhausted" in detail -> "CLOUD_QUOTA"
      causes.any { it is APINotConfiguredException || it is ServiceDisabledException || it is InvalidAPIKeyException } -> "CLOUD_CONFIG"
      causes.any { it is PermissionMissingException } || "permission_denied" in detail -> "CLOUD_ACCESS"
      "model" in detail && ("not_found" in detail || "is not found" in detail) -> "CLOUD_MODEL"
      "busy" in detail && mode != InferenceMode.ONLY_IN_CLOUD -> "BUSY"
      mode == InferenceMode.ONLY_ON_DEVICE && ("token" in detail || "too long" in detail || "input size" in detail) -> "TOO_LONG"
      "unavailable" in detail && mode == InferenceMode.ONLY_ON_DEVICE -> "MODEL_UNAVAILABLE"
      "serialization" in detail || "json" in detail -> "INVALID_RESPONSE"
      mode != InferenceMode.ONLY_ON_DEVICE && !firebase.online() -> "OFFLINE"
      else -> "AI_FAILED"
    }
  }
}
