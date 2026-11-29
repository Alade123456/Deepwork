package expo.modules.deepwork

import android.content.Context
import com.google.firebase.appcheck.AppCheckProviderFactory
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory

internal fun appCheckProvider(context: Context): AppCheckProviderFactory =
  DebugAppCheckProviderFactory.getInstance()
