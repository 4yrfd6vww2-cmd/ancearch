package com.yulia.ansearch

import android.content.Intent
import android.net.VpnService
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.lifecycle.lifecycleScope
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.yulia.ansearch.ui.screens.AiScreen
import com.yulia.ansearch.ui.screens.BrowserScreen
import com.yulia.ansearch.ui.screens.HomeScreen
import com.yulia.ansearch.ui.screens.SettingsScreen
import com.yulia.ansearch.ui.theme.AppTheme
import com.yulia.ansearch.ui.theme.ThemeRepository
import com.yulia.ansearch.vpn.AnVpnService
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private lateinit var themeRepository: ThemeRepository
    private var vpnActive = false

    private val vpnPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        if (result.resultCode == RESULT_OK) startVpnService()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        themeRepository = ThemeRepository(applicationContext)

        setContent {
            val theme by themeRepository.theme.collectAsState(initial = AppTheme())
            AnSearchApp(
                themeFlowValue = theme,
                update = { transform -> lifecycleScope.launch { themeRepository.update(transform) } },
                onReset = { lifecycleScope.launch { themeRepository.resetToDefault() } },
                onRequestVpn = { uri -> requestVpnPermission(uri) },
                vpnActiveProvider = { vpnActive },
            )
        }
    }

    private fun requestVpnPermission(vlessUri: String) {
        lastVlessUri = vlessUri
        val intent = VpnService.prepare(this)
        if (intent != null) {
            vpnPermissionLauncher.launch(intent)
        } else {
            startVpnService()
        }
    }

    private var lastVlessUri: String = ""

    private fun startVpnService() {
        val intent = Intent(this, AnVpnService::class.java)
        intent.putExtra(AnVpnService.EXTRA_VLESS_URI, lastVlessUri)
        startService(intent)
        vpnActive = true
    }
}

@androidx.compose.runtime.Composable
private fun AnSearchApp(
    themeFlowValue: AppTheme,
    update: ((AppTheme) -> AppTheme) -> Unit,
    onReset: () -> Unit,
    onRequestVpn: (String) -> Unit,
    vpnActiveProvider: () -> Boolean,
) {
    val navController: NavHostController = rememberNavController()
    var editMode by remember { mutableStateOf(false) }
    var browserUrl by remember { mutableStateOf(themeFlowValue.homePageUrl) }

    NavHost(navController = navController, startDestination = "home") {
        composable("home") {
            HomeScreen(
                theme = themeFlowValue,
                editMode = editMode,
                onToggleEditMode = { editMode = !editMode },
                onOpenSettings = { navController.navigate("settings") },
                onOpenBrowser = { url ->
                    browserUrl = url
                    navController.navigate("browser")
                },
                onMoveClock = { x, y -> update { t -> t.copy(clock = t.clock.copy(xFraction = x, yFraction = y)) } },
                onMoveSearchBar = { x, y -> update { t -> t.copy(searchBar = t.searchBar.copy(xFraction = x, yFraction = y)) } },
            )
        }
        composable("browser") {
            BrowserScreen(
                theme = themeFlowValue,
                startUrl = browserUrl,
                vpnActive = vpnActiveProvider(),
                onToggleVpn = { onRequestVpn(themeFlowValue.vlessUri) },
                onOpenAi = { navController.navigate("ai") },
                onOpenMenu = { navController.navigate("settings") },
            )
        }
        composable("settings") {
            SettingsScreen(theme = themeFlowValue, update = update, onReset = onReset)
        }
        composable("ai") {
            AiScreen(theme = themeFlowValue)
        }
    }
}
