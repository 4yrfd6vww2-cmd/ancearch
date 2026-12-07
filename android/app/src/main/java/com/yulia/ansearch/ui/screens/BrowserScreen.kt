package com.yulia.ansearch.ui.screens

import android.annotation.SuppressLint
import android.webkit.WebView
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.weight
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.yulia.ansearch.adblock.AdBlockWebViewClient
import com.yulia.ansearch.ui.components.CustomizableTopBar
import com.yulia.ansearch.ui.theme.AppTheme
import com.yulia.ansearch.ui.theme.BarPosition

/**
 * Экран браузера: WebView + настраиваемая панель (сверху или снизу — по theme.topBarPosition).
 * Приватный режим здесь — WebView, которому выключены кэш/история и очищаются куки при закрытии.
 */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun BrowserScreen(
    theme: AppTheme,
    startUrl: String,
    vpnActive: Boolean,
    onToggleVpn: () -> Unit,
    onOpenAi: () -> Unit,
    onOpenMenu: () -> Unit,
) {
    var url by remember { mutableStateOf(startUrl) }
    var isPrivate by remember { mutableStateOf(theme.privateModeDefault) }
    var webViewRef: WebView? by remember { mutableStateOf(null) }

    val topBar: @Composable () -> Unit = {
        CustomizableTopBar(
            theme = theme,
            url = url,
            onUrlChange = { url = it },
            onGo = {
                val target = if (url.startsWith("http")) url else theme.defaultSearchEngine + url
                webViewRef?.loadUrl(target)
            },
            onBack = { webViewRef?.goBack() },
            onForward = { webViewRef?.goForward() },
            onReload = { webViewRef?.reload() },
            onAi = onOpenAi,
            onVpn = onToggleVpn,
            onPrivate = {
                isPrivate = !isPrivate
                if (isPrivate) {
                    android.webkit.CookieManager.getInstance().removeAllCookies(null)
                    webViewRef?.clearHistory()
                    webViewRef?.clearCache(true)
                }
            },
            onMenu = onOpenMenu,
            vpnActive = vpnActive,
            isPrivate = isPrivate,
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        if (theme.topBarPosition == BarPosition.TOP) topBar()

        AndroidView(
            modifier = Modifier.weight(1f),
            factory = { ctx ->
                WebView(ctx).apply {
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    webViewClient = AdBlockWebViewClient(
                        adBlockEnabled = { theme.adBlockEnabled },
                        onPageStarted = { url = it },
                    )
                    webViewRef = this
                    loadUrl(startUrl)
                }
            },
            update = { webViewRef = it },
        )

        if (theme.topBarPosition == BarPosition.BOTTOM) topBar()
    }
}
