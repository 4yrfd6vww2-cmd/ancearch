package com.yulia.ansearch.adblock

// Тот же список доменов, что и в src/adblock.js (Electron-версия), перенесён как есть.
val AD_BLOCK_DOMAINS: List<String> = listOf(
    "doubleclick.net", "googlesyndication.com", "googleadservices.com",
    "google-analytics.com", "googletagmanager.com", "googletagservices.com",
    "adservice.google.com", "adsystem.com", "ads.yahoo.com", "adnxs.com",
    "advertising.com", "advert.bz", "outbrain.com", "taboola.com",
    "scorecardresearch.com", "quantserve.com", "moatads.com", "criteo.com",
    "criteo.net", "pubmatic.com", "rubiconproject.com", "openx.net",
    "mgid.com", "popads.net", "propellerads.com", "adroll.com",
    "yandex.ru/ads", "mc.yandex.ru", "an.yandex.ru", "vk.com/rtrg",
    "facebook.com/tr", "connect.facebook.net", "ad.mail.ru", "top-fwz1.mail.ru",
    "amazon-adsystem.com", "bing.com/ads", "adform.net", "smartadserver.com",
    "media.net", "revcontent.com", "zedo.com", "adtech.de", "serving-sys.com",
    "casalemedia.com", "contextweb.com", "sharethrough.com", "spotxchange.com",
)

fun isAdHost(host: String?): Boolean {
    if (host == null) return false
    return AD_BLOCK_DOMAINS.any { host == it || host.endsWith(".$it") || host.contains(it) }
}
