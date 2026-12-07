package com.yulia.ansearch.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.yulia.ansearch.ui.components.toComposeColor
import com.yulia.ansearch.ui.theme.AppTheme
import com.yulia.ansearch.ui.theme.BarPosition
import com.yulia.ansearch.ui.theme.ClockStyle
import com.yulia.ansearch.ui.theme.SettingsLayoutStyle
import com.yulia.ansearch.ui.theme.ShapeType

private val presetColors = listOf(
    0xFF6C5CE7, 0xFFE84393, 0xFF00B894, 0xFF0984E3, 0xFFE17055,
    0xFFFDCB6E, 0xFF2D3436, 0xFFFFFFFF, 0xFFD63031, 0xFF00CEC9,
)

/**
 * Экран настроек. Он тоже рисуется по теме (цвета, шрифт, компоновка карточки/список) —
 * то есть, настраивая внешний вид, пользователь меняет и то, как выглядят сами настройки.
 */
@Composable
fun SettingsScreen(theme: AppTheme, update: ((AppTheme) -> AppTheme) -> Unit, onReset: () -> Unit) {
    val bg = if (theme.settingsUseThemeColors) theme.backgroundColor.toComposeColor() else MaterialTheme.colorScheme.background
    val fg = if (theme.settingsUseThemeColors) theme.textColor.toComposeColor() else MaterialTheme.colorScheme.onBackground
    val fontScale = theme.settingsFontScale

    LazyColumn(
        modifier = Modifier
            .fillMaxWidth()
            .background(bg)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { Text("Настройки ANsearch", color = fg, fontSize = (22 * fontScale).sp) }

        item {
            SectionCard(theme, fg) {
                Text("Внешний вид", color = fg, fontSize = (18 * fontScale).sp)
                SwitchRow("Тёмная тема", theme.isDark, fg) { update { t -> t.copy(isDark = it) } }
                Text("Акцентный цвет", color = fg, fontSize = (14 * fontScale).sp)
                ColorRow(theme.accentColor, fg) { c -> update { t -> t.copy(accentColor = c) } }
                Text("Общая скруглённость углов: ${theme.globalCornerRadiusDp.toInt()}dp", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.globalCornerRadiusDp,
                    onValueChange = { v -> update { t -> t.copy(globalCornerRadiusDp = v) } },
                    valueRange = 0f..60f,
                )
                Text("Масштаб шрифта: ${"%.1f".format(theme.fontScale)}x", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.fontScale,
                    onValueChange = { v -> update { t -> t.copy(fontScale = v) } },
                    valueRange = 0.7f..1.6f,
                )
            }
        }

        item {
            SectionCard(theme, fg) {
                Text("Часы на главном экране", color = fg, fontSize = (18 * fontScale).sp)
                Text("Форма", color = fg, fontSize = (13 * fontScale).sp)
                ShapeRow(theme.clock.shape, fg) { s -> update { t -> t.copy(clock = t.clock.copy(shape = s)) } }
                Text("Стиль", color = fg, fontSize = (13 * fontScale).sp)
                Row {
                    ChoiceChip("Цифровые", theme.clockStyle == ClockStyle.DIGITAL, fg) {
                        update { t -> t.copy(clockStyle = ClockStyle.DIGITAL) }
                    }
                    ChoiceChip("Стрелочные", theme.clockStyle == ClockStyle.ANALOG, fg) {
                        update { t -> t.copy(clockStyle = ClockStyle.ANALOG) }
                    }
                }
                Text("Размер: ${theme.clock.widthDp.toInt()}dp", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.clock.widthDp,
                    onValueChange = { v -> update { t -> t.copy(clock = t.clock.copy(widthDp = v, heightDp = v)) } },
                    valueRange = 80f..360f,
                )
                Text("Цвет фона часов", color = fg, fontSize = (13 * fontScale).sp)
                ColorRow(theme.clock.backgroundColor, fg) { c -> update { t -> t.copy(clock = t.clock.copy(backgroundColor = c)) } }
                Text("Размер шрифта часов: ${theme.clock.fontSizeSp.toInt()}sp", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.clock.fontSizeSp,
                    onValueChange = { v -> update { t -> t.copy(clock = t.clock.copy(fontSizeSp = v)) } },
                    valueRange = 16f..96f,
                )
                Text("Позицию и место на экране можно менять прямо на главном экране — кнопка \"карандаш\" внизу.", color = fg, fontSize = (12 * fontScale).sp)
            }
        }

        item {
            SectionCard(theme, fg) {
                Text("Верхняя панель браузера", color = fg, fontSize = (18 * fontScale).sp)
                Row {
                    ChoiceChip("Сверху", theme.topBarPosition == BarPosition.TOP, fg) {
                        update { t -> t.copy(topBarPosition = BarPosition.TOP) }
                    }
                    ChoiceChip("Снизу", theme.topBarPosition == BarPosition.BOTTOM, fg) {
                        update { t -> t.copy(topBarPosition = BarPosition.BOTTOM) }
                    }
                }
                Text("Высота панели: ${theme.topBarHeightDp.toInt()}dp", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.topBarHeightDp,
                    onValueChange = { v -> update { t -> t.copy(topBarHeightDp = v) } },
                    valueRange = 40f..96f,
                )
                Text("Цвет панели", color = fg, fontSize = (13 * fontScale).sp)
                ColorRow(theme.topBarBackgroundColor, fg) { c -> update { t -> t.copy(topBarBackgroundColor = c) } }

                val b = theme.topBarButtons
                SwitchRow("Назад/Вперёд", b.back && b.forward, fg) { v ->
                    update { t -> t.copy(topBarButtons = b.copy(back = v, forward = v)) }
                }
                SwitchRow("Обновить", b.reload, fg) { v -> update { t -> t.copy(topBarButtons = b.copy(reload = v)) } }
                SwitchRow("ИИ-ассистент", b.ai, fg) { v -> update { t -> t.copy(topBarButtons = b.copy(ai = v)) } }
                SwitchRow("VPN", b.vpn, fg) { v -> update { t -> t.copy(topBarButtons = b.copy(vpn = v)) } }
                SwitchRow("Приватный режим", b.privateMode, fg) { v -> update { t -> t.copy(topBarButtons = b.copy(privateMode = v)) } }
                SwitchRow("Меню", b.menu, fg) { v -> update { t -> t.copy(topBarButtons = b.copy(menu = v)) } }
            }
        }

        item {
            SectionCard(theme, fg) {
                Text("Браузер", color = fg, fontSize = (18 * fontScale).sp)
                SwitchRow("Блокировщик рекламы", theme.adBlockEnabled, fg) { v -> update { t -> t.copy(adBlockEnabled = v) } }
                SwitchRow("Приватный режим по умолчанию", theme.privateModeDefault, fg) { v -> update { t -> t.copy(privateModeDefault = v) } }
                Text("Домашняя страница", color = fg, fontSize = (13 * fontScale).sp)
                OutlinedTextField(
                    value = theme.homePageUrl,
                    onValueChange = { v -> update { t -> t.copy(homePageUrl = v) } },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                )
            }
        }

        item {
            SectionCard(theme, fg) {
                Text("VPN (VLESS-ссылка)", color = fg, fontSize = (18 * fontScale).sp)
                OutlinedTextField(
                    value = theme.vlessUri,
                    onValueChange = { v -> update { t -> t.copy(vlessUri = v) } },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("vless://...") },
                    singleLine = true,
                )
            }
        }

        item {
            SectionCard(theme, fg) {
                Text("Сами настройки", color = fg, fontSize = (18 * fontScale).sp)
                Row {
                    ChoiceChip("Список", theme.settingsLayoutStyle == SettingsLayoutStyle.LIST, fg) {
                        update { t -> t.copy(settingsLayoutStyle = SettingsLayoutStyle.LIST) }
                    }
                    ChoiceChip("Карточки", theme.settingsLayoutStyle == SettingsLayoutStyle.CARDS, fg) {
                        update { t -> t.copy(settingsLayoutStyle = SettingsLayoutStyle.CARDS) }
                    }
                }
                SwitchRow("Красить настройки в цвета темы", theme.settingsUseThemeColors, fg) { v ->
                    update { t -> t.copy(settingsUseThemeColors = v) }
                }
                Text("Масштаб шрифта настроек: ${"%.1f".format(theme.settingsFontScale)}x", color = fg, fontSize = (13 * fontScale).sp)
                Slider(
                    value = theme.settingsFontScale,
                    onValueChange = { v -> update { t -> t.copy(settingsFontScale = v) } },
                    valueRange = 0.7f..1.6f,
                )
            }
        }

        item {
            androidx.compose.material3.TextButton(onClick = onReset) {
                Text("Сбросить всё к стандартному виду", color = fg)
            }
        }
    }
}

@Composable
private fun SectionCard(theme: AppTheme, fg: androidx.compose.ui.graphics.Color, content: @Composable () -> Unit) {
    if (theme.settingsLayoutStyle == SettingsLayoutStyle.CARDS) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = theme.surfaceColor.toComposeColor()),
            shape = RoundedCornerShape(theme.globalCornerRadiusDp.dp),
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                content()
            }
        }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            content()
        }
    }
}

@Composable
private fun SwitchRow(label: String, checked: Boolean, fg: androidx.compose.ui.graphics.Color, onChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(label, color = fg)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}

@Composable
private fun ColorRow(selected: Long, fg: androidx.compose.ui.graphics.Color, onPick: (Long) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        presetColors.forEach { c ->
            androidx.compose.foundation.layout.Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(CircleShape)
                    .background(c.toComposeColor())
                    .then(
                        if (c == selected) Modifier.border(2.dp, fg, CircleShape) else Modifier,
                    )
                    .clickableNoRipple { onPick(c) },
            )
        }
    }
}

@Composable
private fun Modifier.clickableNoRipple(onClick: () -> Unit): Modifier =
    this.clickable(
        interactionSource = remember { MutableInteractionSource() },
        indication = null,
        onClick = onClick,
    )

@Composable
private fun ShapeRow(selected: ShapeType, fg: androidx.compose.ui.graphics.Color, onPick: (ShapeType) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        ShapeType.values().forEach { s ->
            ChoiceChip(s.name, selected == s, fg) { onPick(s) }
        }
    }
}

@Composable
private fun ChoiceChip(label: String, selected: Boolean, fg: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    androidx.compose.material3.FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(label, color = fg) },
        modifier = Modifier.padding(end = 6.dp),
    )
}
