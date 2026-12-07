package com.yulia.ansearch.adblock

import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.ByteArrayInputStream

/**
 * WebViewClient, который режет запросы к рекламным/трекинговым доменам ещё до загрузки —
 * аналог shouldInterceptRequest из Electron-версии (src/adblock.js).
 */
open class AdBlockWebViewClient(
    private val adBlockEnabled: () -> Boolean,
    private val onPageStarted: ((String) -> Unit)? = null,
    private val onPageFinished: ((String) -> Unit)? = null,
) : WebViewClient() {

    override fun shouldInterceptRequest(
        view: WebView,
        request: WebResourceRequest,
    ): WebResourceResponse? {
        if (adBlockEnabled() && isAdHost(request.url.host)) {
            return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
        }
        return super.shouldInterceptRequest(view, request)
    }

    override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
        super.onPageStarted(view, url, favicon)
        url?.let { onPageStarted?.invoke(it) }
    }

    override fun onPageFinished(view: WebView, url: String?) {
        super.onPageFinished(view, url)
        url?.let { onPageFinished?.invoke(it) }
    }
}
