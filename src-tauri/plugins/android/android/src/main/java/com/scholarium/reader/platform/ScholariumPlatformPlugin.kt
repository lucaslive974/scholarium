package com.scholarium.reader.platform

import android.app.Activity
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin

@InvokeArg
class SetSystemBarsArgs {
    var isDark: Boolean = true
}

@InvokeArg
class SetBackNavigationEnabledArgs {
    var enabled: Boolean = false
}

@TauriPlugin
class ScholariumPlatformPlugin(private val activity: Activity) : Plugin(activity) {
    private var backCallback: OnBackPressedCallback? = null

    override fun load(webView: WebView) {
        super.load(webView)
        val componentActivity = activity as? ComponentActivity ?: return
        val callback = object : OnBackPressedCallback(false) {
            override fun handleOnBackPressed() {
                webView.post {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('scholarium:android-back'));",
                        null
                    )
                }
            }
        }
        backCallback = callback
        activity.runOnUiThread {
            componentActivity.onBackPressedDispatcher.addCallback(componentActivity, callback)
        }
    }

    @Command
    fun setSystemBars(invoke: Invoke) {
        val args = invoke.parseArgs(SetSystemBarsArgs::class.java)
        activity.runOnUiThread {
            val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
            controller.isAppearanceLightStatusBars = !args.isDark
            controller.isAppearanceLightNavigationBars = !args.isDark
        }
        invoke.resolve()
    }

    @Command
    fun setBackNavigationEnabled(invoke: Invoke) {
        val args = invoke.parseArgs(SetBackNavigationEnabledArgs::class.java)
        activity.runOnUiThread {
            backCallback?.isEnabled = args.enabled
        }
        invoke.resolve()
    }
}
