package expo.modules.deepwork

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.MemoryCacheSettings
import com.google.firebase.firestore.Source
import kotlinx.coroutines.tasks.await

internal class WorkspaceSync(private val firebase: DeepWorkFirebase) {
  private fun app(guest: Boolean) = if (guest) firebase.guestApp() else firebase.app()

  private val accountDb by lazy { database(false) }
  private val guestDb by lazy { database(true) }

  private fun database(guest: Boolean): FirebaseFirestore =
    FirebaseFirestore.getInstance(app(guest)).apply {
      firestoreSettings = com.google.firebase.firestore.FirebaseFirestoreSettings.Builder()
        .setLocalCacheSettings(MemoryCacheSettings.newBuilder().build())
        .build()
    }

  suspend fun uid(guest: Boolean): String {
    val auth = FirebaseAuth.getInstance(app(guest))
    val user = auth.currentUser ?: if (guest) auth.signInAnonymously().await().user else null
    return user?.uid ?: throw DeepWorkError("SYNC_AUTH")
  }

  private fun records(guest: Boolean, uid: String) =
    if (FirebaseAuth.getInstance(app(guest)).currentUser?.uid == uid) {
      (if (guest) guestDb else accountDb).collection("workspaces").document(uid).collection("records")
    } else throw DeepWorkError("SYNC_AUTH")

  suspend fun read(guest: Boolean, uid: String): Map<String, String> = onlineRequest {
    records(guest, uid).get(Source.SERVER).await().documents.associate {
      it.id to (it.getString("value") ?: throw DeepWorkError("SYNC_DATA"))
    }
  }

  suspend fun write(guest: Boolean, uid: String, entries: Map<String, String>, priorTimer: String, takeover: Boolean) = onlineRequest {
    val records = records(guest, uid)
    val db = if (guest) guestDb else accountDb
    val timer = entries["state_timer"]
    val coupled = if (timer != null && !takeover) {
      entries.filterKeys { it == "state_focus" || it.startsWith("goal_") }.takeIf { it.size < 400 }.orEmpty()
    } else emptyMap()
    if (timer != null) {
      val ref = records.document("state_timer")
      val applied = db.runTransaction { transaction ->
        val previous = transaction.get(ref).getString("value").orEmpty()
        if (previous == timer) return@runTransaction true
        if (previous != priorTimer) return@runTransaction false
        val goalWrites = coupled.map { (id, value) ->
          val goalRef = records.document(id)
          Triple(goalRef, transaction.get(goalRef).getString("value"), value)
        }
        transaction.set(ref, mapOf("value" to timer))
        for ((record, old, value) in goalWrites) {
          if (old != "null") transaction.set(record, mapOf("value" to value))
        }
        true
      }.await()
      if (!applied && takeover) throw DeepWorkError("SYNC_TIMER")
    }
    for ((id, value) in entries) {
      if (id == "state_timer" || id in coupled) continue
      val ref = records.document(id)
      db.runTransaction { transaction ->
        val previous = transaction.get(ref).getString("value")
        if (previous != value && previous != "null") {
          transaction.set(ref, mapOf("value" to value))
        }
      }.await()
    }
  }

  private suspend fun <T> onlineRequest(block: suspend () -> T): T {
    if (!firebase.online()) throw DeepWorkError("SYNC_OFFLINE")
    return try {
      block()
    } catch (error: FirebaseFirestoreException) {
      if (error.code == FirebaseFirestoreException.Code.UNAVAILABLE ||
        error.code == FirebaseFirestoreException.Code.DEADLINE_EXCEEDED) throw DeepWorkError("SYNC_OFFLINE")
      throw DeepWorkError("SYNC_FAILED")
    }
  }
}
