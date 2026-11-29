package expo.modules.deepwork

import android.app.Activity
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.appcheck.FirebaseAppCheck
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.FirebaseRemoteConfigSettings
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull

internal data class AiSettings(
  val cloudModel: String = "gemini-4-hydrogen",
  val modelOption: String = "PREVIEW",
  val retryMax: Int = 3,
  val cloudEnabled: Boolean = true,
)

internal class DeepWorkFirebase(private val context: Context) {
  companion object {
    private val initializationLock = Any()
    private var appCheckInstalled = false
  }

  private val configLock = Mutex()
  @Volatile var settings = AiSettings()
    private set
  private var loaded = false

  fun app(): FirebaseApp = synchronized(initializationLock) {
    val app = FirebaseApp.getApps(context).firstOrNull { it.name == FirebaseApp.DEFAULT_APP_NAME }
      ?: FirebaseApp.initializeApp(context)
      ?: throw DeepWorkError("FIREBASE_UNAVAILABLE")
    if (!appCheckInstalled) {
      FirebaseAppCheck.getInstance(app).installAppCheckProviderFactory(appCheckProvider(context))
      appCheckInstalled = true
    }
    app
  }

  fun guestApp(): FirebaseApp = synchronized(initializationLock) {
    FirebaseApp.getApps(context).firstOrNull { it.name == "deep-work-guest" }
      ?: FirebaseApp.initializeApp(context, app().options, "deep-work-guest")
  }

  fun isConfigured(): Boolean = FirebaseApp.getApps(context).any { it.name == FirebaseApp.DEFAULT_APP_NAME }

  fun online(): Boolean {
    val manager = context.getSystemService(ConnectivityManager::class.java) ?: return false
    val network = manager.activeNetwork ?: return false
    return manager.getNetworkCapabilities(network)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
  }

  private fun activate(config: FirebaseRemoteConfig) {
    val defaults = AiSettings()
    settings = AiSettings(
      cloudModel = config.getString("ai_cloud_model").takeIf {
        it in setOf("gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen")
      } ?: defaults.cloudModel,
      modelOption = config.getString("ai_on_device_model_option").takeIf {
        it == "PREVIEW" || it == "PREVIEW_FAST"
      } ?: defaults.modelOption,
      retryMax = config.getLong("ai_retry_max").takeIf { it in 1..3 }?.toInt() ?: defaults.retryMax,
      cloudEnabled = if (config.getValue("ai_cloud_enabled").source == FirebaseRemoteConfig.VALUE_SOURCE_STATIC) {
        defaults.cloudEnabled
      } else {
        config.getBoolean("ai_cloud_enabled")
      },
    )
  }

  suspend fun loadConfig() = configLock.withLock {
    if (loaded) return@withLock
    val config = FirebaseRemoteConfig.getInstance(app())
    activate(config)
    if (!online()) return@withLock
    val fetched = withTimeoutOrNull(2_500) {
      try {
        config.setConfigSettingsAsync(
          FirebaseRemoteConfigSettings.Builder()
            .setFetchTimeoutInSeconds(2)
            .setMinimumFetchIntervalInSeconds(900)
            .build(),
        ).await()
        config.fetchAndActivate().await()
        activate(config)
        true
      } catch (error: CancellationException) {
        throw error
      } catch (_: Exception) {
        false
      }
    }
    loaded = fetched == true
  }

  fun currentUser(): Map<String, Any?>? {
    if (!isConfigured()) return null
    return FirebaseAuth.getInstance(app()).currentUser?.let(::profile)
  }

  private fun profile(user: FirebaseUser): Map<String, Any?> =
    mapOf("uid" to user.uid, "displayName" to user.displayName)

  suspend fun signIn(activity: Activity, linkGuest: Boolean): Map<String, Any?> {
    val auth = FirebaseAuth.getInstance(app())
    val resource = context.resources.getIdentifier("default_web_client_id", "string", context.packageName)
    if (resource == 0) throw DeepWorkError("AUTH_UNAVAILABLE")
    val option = GetSignInWithGoogleOption.Builder(context.getString(resource)).build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    val credential = try {
      CredentialManager.create(activity).getCredential(activity, request).credential
    } catch (_: GetCredentialCancellationException) {
      throw DeepWorkError("AUTH_CANCELLED")
    }
    if (credential !is CustomCredential ||
      credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
    ) throw DeepWorkError("AUTH_UNAVAILABLE")
    val token = GoogleIdTokenCredential.createFrom(credential.data).idToken
    val google = GoogleAuthProvider.getCredential(token, null)
    if (linkGuest) {
      val guest = FirebaseAuth.getInstance(guestApp()).currentUser
        ?: throw DeepWorkError("SYNC_AUTH")
      if (guest.isAnonymous) guest.linkWithCredential(google).await()
    }
    val user = auth.signInWithCredential(google).await().user
      ?: throw DeepWorkError("AUTH_UNAVAILABLE")
    return profile(user)
  }

  suspend fun signOut() {
    if (!isConfigured()) return
    FirebaseAuth.getInstance(app()).signOut()
    try {
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    } catch (error: CancellationException) {
      throw error
    } catch (_: Exception) {
      // Firebase is already signed out. There is no local account session to recover.
    }
  }
}
