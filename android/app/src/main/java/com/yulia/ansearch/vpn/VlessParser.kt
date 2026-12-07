package com.yulia.ansearch.vpn

import java.net.URI
import java.net.URLDecoder

data class VlessConfig(
    val id: String,
    val address: String,
    val port: Int,
    val network: String,
    val security: String,
    val flow: String?,
    val path: String?,
    val host: String?,
    val serviceName: String?,
    val sni: String?,
)

/** Порт разбора vless:// ссылки из src/vless.js. */
fun parseVlessUri(uri: String): VlessConfig {
    val u = URI(uri)
    require(u.scheme == "vless") { "Это не vless:// ссылка" }

    val id = URLDecoder.decode(u.userInfo ?: "", "UTF-8")
    val address = u.host ?: ""
    val port = if (u.port > 0) u.port else 443

    val query = (u.query ?: "").split("&").filter { it.isNotBlank() }
        .associate {
            val parts = it.split("=", limit = 2)
            parts[0] to URLDecoder.decode(parts.getOrElse(1) { "" }, "UTF-8")
        }

    return VlessConfig(
        id = id,
        address = address,
        port = port,
        network = query["type"] ?: "tcp",
        security = query["security"] ?: "none",
        flow = query["flow"],
        path = query["path"],
        host = query["host"],
        serviceName = query["serviceName"],
        sni = query["sni"] ?: address,
    )
}
