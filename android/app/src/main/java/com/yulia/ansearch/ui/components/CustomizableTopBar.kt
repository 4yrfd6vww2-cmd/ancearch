package com.yulia.ansearch.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.weight
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Icon
import androidx.compose.ui.res.painterResource
import com.yulia.ansearch.R
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.yulia.ansearch.ui.theme.AppTheme

/**
 * Полностью настраиваемая верхняя (или нижняя) панель браузера: позиция, высота,
 * форма, цвет и набор видимых кнопок берутся из AppTheme.
 */
@Composable
fun CustomizableTopBar(
    theme: AppTheme,
    url: String,
    onUrlChange: (String) -> Unit,
    onGo: () -> Unit,
    onBack: () -> Unit,
    onForward: () -> Unit,
    onReload: () -> Unit,
    onAi: () -> Unit,
    onVpn: () -> Unit,
    onPrivate: () -> Unit,
    onMenu: () -> Unit,
    vpnActive: Boolean,
    isPrivate: Boolean,
) {
    val btns = theme.topBarButtons
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(theme.topBarHeightDp.dp)
            .background(theme.topBarBackgroundColor.toComposeColor())
            .padding(horizontal = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (btns.back) iconBtn(Icons.Filled.ArrowBack, theme.textColor.toComposeColor(), onBack)
        if (btns.forward) iconBtn(Icons.Filled.ArrowForward, theme.textColor.toComposeColor(), onForward)
        if (btns.reload) iconBtn(Icons.Filled.Refresh, theme.textColor.toComposeColor(), onReload)

        OutlinedTextField(
            value = url,
            onValueChange = onUrlChange,
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 4.dp),
            singleLine = true,
            shape = RoundedCornerShape((theme.topBarHeightDp / 2.2f).dp),
            textStyle = androidx.compose.ui.text.TextStyle(fontSize = 14.sp),
            colors = TextFieldDefaults.colors(
                focusedContainerColor = theme.surfaceColor.toComposeColor(),
                unfocusedContainerColor = theme.surfaceColor.toComposeColor(),
                focusedTextColor = theme.textColor.toComposeColor(),
                unfocusedTextColor = theme.textColor.toComposeColor(),
            ),
            keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(
                imeAction = androidx.compose.ui.text.input.ImeAction.Go,
            ),
            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onGo = { onGo() }),
        )

        if (btns.privateMode) iconBtn(
            Icons.Filled.Lock,
            if (isPrivate) theme.accentColor.toComposeColor() else theme.textColor.toComposeColor(),
            onPrivate,
        )
        if (btns.ai) iconBtnRes(R.drawable.ic_ai, theme.textColor.toComposeColor(), onAi)
        if (btns.vpn) iconBtnRes(
            R.drawable.ic_vpn,
            if (vpnActive) theme.accentColor.toComposeColor() else theme.textColor.toComposeColor(),
            onVpn,
        )
        if (btns.menu) iconBtn(Icons.Filled.Menu, theme.textColor.toComposeColor(), onMenu)
    }
}

@Composable
private fun RowScope.iconBtn(icon: androidx.compose.ui.graphics.vector.ImageVector, tint: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(icon, contentDescription = null, tint = tint)
    }
}

@Composable
private fun RowScope.iconBtnRes(resId: Int, tint: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(painterResource(resId), contentDescription = null, tint = tint)
    }
}
