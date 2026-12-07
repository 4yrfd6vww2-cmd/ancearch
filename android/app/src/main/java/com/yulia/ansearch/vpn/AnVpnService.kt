package com.yulia.ansearch.vpn

import android.content.Intent
import android.net.VpnService
import android.os.ParcelFileDescriptor

/**
 * Базовый каркас VPN-сервиса для кнопки VPN в верхней панели.
 *
 * ВАЖНО (честно, чтобы не вводить в заблуждение): это пока только системный
 * VPN-интерфейс (Android показывает иконку "подключен VPN" и разрешение на
 * перехват трафика). Реальный разбор и туннелирование трафика по протоколу
 * VLESS (как делает vless.js через Xray-core в Windows-версии) сюда ещё не
 * подключены — для этого нужно собрать/подключить ядро Xray под Android
 * (например через JNI/AAR, это отдельная большая задача). Конфиг из
 * VlessParser уже парсится и хранится — ядро можно доключить следующим шагом.
 */
class AnVpnService : VpnService() {

    private var tunInterface: ParcelFileDescriptor? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val vlessUri = intent?.getStringExtra(EXTRA_VLESS_URI)
        if (vlessUri.isNullOrBlank()) {
            stopSelf()
            return START_NOT_STICKY
        }
        startTunnel(vlessUri)
        return START_STICKY
    }

    private fun startTunnel(vlessUri: String) {
        try {
            val config = parseVlessUri(vlessUri)
            val builder = Builder()
                .setSession("ANsearch VPN")
                .addAddress("10.0.0.2", 32)
                .addDnsServer("1.1.1.1")
                .addRoute("0.0.0.0", 0)
            tunInterface = builder.establish()
            // TODO: передать fd из tunInterface в ядро Xray, настроенное по `config`,
            // как только оно будет подключено к проекту.
        } catch (e: Exception) {
            stopSelf()
        }
    }

    override fun onDestroy() {
        tunInterface?.close()
        tunInterface = null
        super.onDestroy()
    }

    companion object {
        const val EXTRA_VLESS_URI = "vless_uri"
    }
}
