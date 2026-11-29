package expo.modules.deepwork

import android.content.Context
import com.google.firebase.appcheck.AppCheckProviderFactory
import com.google.firebase.appcheck.recaptcha.RecaptchaAppCheckProviderFactory

internal fun appCheckProvider(context: Context): AppCheckProviderFactory {
  val resource = context.resources.getIdentifier("deep_work_recaptcha_site_key", "string", context.packageName)
  check(resource != 0) { "Missing release App Check site key" }
  return RecaptchaAppCheckProviderFactory.getInstance(context.getString(resource))
}
