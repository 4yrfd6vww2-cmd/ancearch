package com.yulia.ansearch.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.yulia.ansearch.ui.components.CustomizableClock
import com.yulia.ansearch.ui.components.toComposeColor
import com.yulia.ansearch.ui.theme.AppTheme
import com.yulia.ansearch.ui.theme.WidgetStyle
import kotlin.math.max
import kotlin.math.min

/**
 * Главный экран: холст, на котором живут настраиваемые виджеты (сейчас — часы и
 * поисковая строка). В режиме редактирования их можно перетаскивать пальцем —
 * позиция (xFraction/yFraction) сразу сохраняется в тему.
 */
@Composable
fun HomeScreen(
    theme: AppTheme,
    editMode: Boolean,
    onToggleEditMode: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenBrowser: (String) -> Unit,
    onMoveClock: (Float, Float) -> Unit,
    onMoveSearchBar: (Float, Float) -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(theme.homeBackgroundColor.toComposeColor()),
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val widthPx = constraints.maxWidth.toFloat()
            val heightPx = constraints.maxHeight.toFloat()

            DraggableWidget(
                style = theme.clock,
                editMode = editMode,
                containerWidthPx = widthPx,
                containerHeightPx = heightPx,
                onMoved = onMoveClock,
            ) {
                CustomizableClock(style = theme.clock, clockStyle = theme.clockStyle)
            }

            DraggableWidget(
                style = theme.searchBar,
                editMode = editMode,
                containerWidthPx = widthPx,
                containerHeightPx = heightPx,
                onMoved = onMoveSearchBar,
            ) {
                SearchPill(theme = theme, onGo = { q -> onOpenBrowser(theme.defaultSearchEngine + q) })
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(20.dp),
        ) {
            FloatingActionButton(onClick = onToggleEditMode, modifier = Modifier.padding(bottom = 12.dp)) {
                Icon(Icons.Filled.Edit, contentDescription = "Режим редактирования")
            }
            FloatingActionButton(onClick = onOpenSettings) {
                Icon(Icons.Filled.Settings, contentDescription = "Настройки")
            }
        }
    }
}

@Composable
private fun DraggableWidget(
    style: WidgetStyle,
    editMode: Boolean,
    containerWidthPx: Float,
    containerHeightPx: Float,
    onMoved: (Float, Float) -> Unit,
    content: @Composable () -> Unit,
) {
    if (!style.visible) return
    val density = LocalDensity.current
    val xPx = style.xFraction * containerWidthPx
    val yPx = style.yFraction * containerHeightPx

    Box(
        modifier = Modifier
            .offset(
                x = with(density) { xPx.toDp() - style.widthDp.dp / 2 },
                y = with(density) { yPx.toDp() - style.heightDp.dp / 2 },
            )
            .then(
                if (editMode) Modifier.pointerInput(style) {
                    detectDragGestures { change, dragAmount ->
                        change.consume()
                        val newXFrac = clamp01((xPx + dragAmount.x) / containerWidthPx)
                        val newYFrac = clamp01((yPx + dragAmount.y) / containerHeightPx)
                        onMoved(newXFrac, newYFrac)
                    }
                } else Modifier,
            ),
    ) {
        content()
    }
}

private fun clamp01(v: Float) = max(0f, min(1f, v))

@Composable
private fun SearchPill(theme: AppTheme, onGo: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    val shape = com.yulia.ansearch.ui.components.shapeFor(
        theme.searchBar.shape,
        theme.searchBar.cornerRadiusDp.dp,
        theme.searchBar.heightDp.dp,
    )
    OutlinedTextField(
        value = text,
        onValueChange = { text = it },
        modifier = Modifier
            .width(theme.searchBar.widthDp.dp)
            .height(theme.searchBar.heightDp.dp),
        placeholder = { Text("Поиск в DuckDuckGo…") },
        shape = shape,
        singleLine = true,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go),
        keyboardActions = KeyboardActions(onGo = { onGo(text) }),
    )
}
