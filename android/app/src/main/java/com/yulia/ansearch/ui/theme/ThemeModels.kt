package com.yulia.ansearch.ui.theme

import kotlinx.serialization.Serializable

/** Форма, в которую можно "одеть" любой виджет (часы, панель, кнопки, поисковую строку). */
@Serializable
enum class ShapeType { CIRCLE, SQUARE, ROUNDED, PILL, HEXAGON }

/** Стиль отображения часов. */
@Serializable
enum class ClockStyle { DIGITAL, ANALOG }

/** Где живёт верхняя (она же нижняя) панель браузера. */
@Serializable
enum class BarPosition { TOP, BOTTOM }

/** Как выглядит экран настроек: список или карточки. */
@Serializable
enum class SettingsLayoutStyle { LIST, CARDS }

@Serializable
enum class FontChoice { DEFAULT, SERIF, MONOSPACE, CURSIVE, CONDENSED }

/**
 * Универсальное описание одного виджета на главном экране: позиция, размер, форма, цвета,
 * шрифт. Один и тот же класс обслуживает часы, поисковую строку, ярлыки — всё, что лежит
 * на холсте главного экрана и может быть подвинуто/изменено пользователем.
 */
@Serializable
data class WidgetStyle(
    val xFraction: Float = 0.5f,
    val yFraction: Float = 0.3f,
    val widthDp: Float = 160f,
    val heightDp: Float = 160f,
    val shape: ShapeType = ShapeType.CIRCLE,
    val cornerRadiusDp: Float = 24f,
    val backgroundColor: Long = 0xFF1E1E1E,
    val foregroundColor: Long = 0xFFFFFFFF,
    val borderColor: Long = 0x00000000,
    val borderWidthDp: Float = 0f,
    val fontSizeSp: Float = 42f,
    val font: FontChoice = FontChoice.DEFAULT,
    val opacity: Float = 1f,
    val visible: Boolean = true,
)

/** Какие кнопки показывать на верхней панели браузера, и в каком порядке важности. */
@Serializable
data class TopBarButtons(
    val back: Boolean = true,
    val forward: Boolean = true,
    val reload: Boolean = true,
    val ai: Boolean = true,
    val vpn: Boolean = true,
    val privateMode: Boolean = true,
    val menu: Boolean = true,
)

/**
 * Полная тема приложения. Хранится целиком одним JSON-блобом в DataStore и применяется
 * абсолютно везде: на главном экране, в браузере и даже в самом экране настроек —
 * так что настройки тоже можно перекрасить и пересобрать под себя.
 */
@Serializable
data class AppTheme(
    val isDark: Boolean = true,
    val accentColor: Long = 0xFF6C5CE7,
    val backgroundColor: Long = 0xFF0F0F14,
    val surfaceColor: Long = 0xFF1A1A22,
    val textColor: Long = 0xFFF2F2F5,
    val globalCornerRadiusDp: Float = 16f,
    val globalFont: FontChoice = FontChoice.DEFAULT,
    val fontScale: Float = 1f,
    val homeBackgroundColor: Long = 0xFF0F0F14,
    val homeWallpaperUri: String? = null,

    val clockStyle: ClockStyle = ClockStyle.DIGITAL,
    val clock: WidgetStyle = WidgetStyle(
        xFraction = 0.5f, yFraction = 0.22f,
        widthDp = 200f, heightDp = 200f,
        shape = ShapeType.CIRCLE,
        backgroundColor = 0xFF6C5CE7,
        foregroundColor = 0xFFFFFFFF,
        fontSizeSp = 40f,
    ),
    val searchBar: WidgetStyle = WidgetStyle(
        xFraction = 0.5f, yFraction = 0.55f,
        widthDp = 300f, heightDp = 56f,
        shape = ShapeType.PILL,
        backgroundColor = 0xFF1A1A22,
        foregroundColor = 0xFFF2F2F5,
        fontSizeSp = 16f,
    ),

    val topBarPosition: BarPosition = BarPosition.TOP,
    val topBarHeightDp: Float = 56f,
    val topBarShape: ShapeType = ShapeType.ROUNDED,
    val topBarButtons: TopBarButtons = TopBarButtons(),
    val topBarBackgroundColor: Long = 0xFF1A1A22,

    val defaultSearchEngine: String = "https://duckduckgo.com/?q=",
    val homePageUrl: String = "https://duckduckgo.com/",
    val adBlockEnabled: Boolean = true,
    val privateModeDefault: Boolean = false,

    val settingsLayoutStyle: SettingsLayoutStyle = SettingsLayoutStyle.CARDS,
    val settingsFontScale: Float = 1f,
    val settingsUseThemeColors: Boolean = true,

    val vlessUri: String = "",
)
