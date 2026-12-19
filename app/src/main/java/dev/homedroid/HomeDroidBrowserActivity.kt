package dev.homedroid

import android.app.Activity
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView

/**
 * HomeDroid's built-in, text-first browser.
 * No Chromium browser binary is bundled: Android's shared System WebView provider is used.
 * JavaScript and remote images are off by default to reduce renderer memory.
 */
class HomeDroidBrowserActivity : Activity() {
    private lateinit var browser: WebView
    private lateinit var address: EditText
    private lateinit var imageToggle: Button
    private lateinit var status: TextView
    private var imagesEnabled = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(8), dp(8), dp(8), dp(4))
        }
        val toolbar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        address = EditText(this).apply {
            isSingleLine = true
            hint = "Search or enter address"
            imeOptions = EditorInfo.IME_ACTION_GO
            setSelectAllOnFocus(true)
            setTextSize(14f)
            setOnEditorActionListener { _, action, _ ->
                if (action == EditorInfo.IME_ACTION_GO) { navigate(); true } else false
            }
        }
        toolbar.addView(address, LinearLayout.LayoutParams(0, dp(48), 1f))
        toolbar.addView(actionButton("Go") { navigate() })
        root.addView(toolbar)

        val controls = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        controls.addView(actionButton("Back") { if (browser.canGoBack()) browser.goBack() })
        controls.addView(actionButton("Reload") { browser.reload() })
        controls.addView(actionButton("Home") { loadHome() })
        imageToggle = actionButton("Images: Off") {
            imagesEnabled = !imagesEnabled
            browser.settings.loadsImagesAutomatically = imagesEnabled
            browser.settings.blockNetworkImage = !imagesEnabled
            imageToggle.text = if (imagesEnabled) "Images: On" else "Images: Off"
            browser.reload()
        }
        controls.addView(imageToggle)
        root.addView(controls)

        status = TextView(this).apply {
            text = "HomeDroid Browser Lite · text-first mode"
            textSize = 12f
            setPadding(dp(4), dp(3), dp(4), dp(3))
        }
        root.addView(status)

        browser = WebView(this).apply {
            settings.apply {
                javaScriptEnabled = false
                domStorageEnabled = false
                databaseEnabled = false
                setSupportMultipleWindows(false)
                javaScriptCanOpenWindowsAutomatically = false
                loadsImagesAutomatically = false
                blockNetworkImage = true
                blockNetworkLoads = false
                cacheMode = android.webkit.WebSettings.LOAD_DEFAULT
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                mediaPlaybackRequiresUserGesture = true
                allowFileAccess = false
                allowContentAccess = false
                if (android.os.Build.VERSION.SDK_INT >= 26) safeBrowsingEnabled = true
            }
            setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_BOUND, true)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val scheme = request.url.scheme?.lowercase()
                    return scheme !in setOf("http", "https")
                }
                override fun onPageFinished(view: WebView, url: String) {
                    if (!isFinishing && !isDestroyed) {
                        address.setText(url)
                        status.text = "HomeDroid Browser Lite · " + if (imagesEnabled) "images on" else "text-first"
                    }
                }
                override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                    status.text = "Page closed to recover memory. Go back or enter another address."
                    view.visibility = View.GONE
                    return true
                }
            }
            webChromeClient = WebChromeClient()
        }
        root.addView(browser, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)

        val initial = intent.getStringExtra("url") ?: "https://lite.duckduckgo.com/lite/"
        address.setText(initial)
        browser.loadUrl(normalize(initial))
    }

    private fun actionButton(label: String, action: () -> Unit) =
        Button(this).apply {
            text = label
            textSize = 12f
            isAllCaps = false
            setPadding(dp(5), 0, dp(5), 0)
            setOnClickListener { action() }
        }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun normalize(raw: String): String {
        val value = raw.trim()
        if (value.isEmpty()) return "https://lite.duckduckgo.com/lite/"
        if (value.contains(' ') || (!value.contains('.') && !value.startsWith("http"))) {
            return "https://lite.duckduckgo.com/lite/?q=" + Uri.encode(value)
        }
        return if (value.startsWith("http://") || value.startsWith("https://")) value else "https://$value"
    }

    private fun navigate() {
        val url = normalize(address.text.toString())
        address.setText(url)
        browser.visibility = View.VISIBLE
        browser.loadUrl(url)
    }

    private fun loadHome() {
        val home = "https://lite.duckduckgo.com/lite/"
        address.setText(home)
        browser.visibility = View.VISIBLE
        browser.loadUrl(home)
    }

    override fun onResume() {
        super.onResume()
        if (::browser.isInitialized) {
            WebView.resumeTimers()
            browser.onResume()
        }
    }

    override fun onPause() {
        if (::browser.isInitialized) {
            browser.onPause()
            WebView.pauseTimers()
        }
        super.onPause()
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (::browser.isInitialized && level >= android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            browser.clearCache(false)
        }
    }

    override fun onBackPressed() {
        if (::browser.isInitialized && browser.canGoBack()) browser.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        if (::browser.isInitialized) {
            browser.stopLoading()
            browser.loadUrl("about:blank")
            browser.clearHistory()
            browser.clearCache(false)
            browser.removeAllViews()
            browser.destroy()
        }
        super.onDestroy()
    }
}
