package com.yulia.ansearch.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.yulia.ansearch.ui.theme.ClockStyle
import com.yulia.ansearch.ui.theme.WidgetStyle
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import androidx.compose.foundation.Canvas
import kotlin.math.cos
import kotlin.math.sin

/**
 * Часы на главном экране: форма, размер, цвет фона/текста и шрифт полностью берутся
 * из WidgetStyle, то есть управляются из настроек/режима редактирования без единой
 * правки кода.
 */
@Composable
fun CustomizableClock(style: WidgetStyle, clockStyle: ClockStyle, modifier: Modifier = Modifier) {
    var now by remember { mutableStateOf(Date()) }
    LaunchedEffectTick { now = Date() }

    val shape = shapeFor(style.shape, style.cornerRadiusDp.dp, style.heightDp.dp)
    Box(
        modifier = modifier
            .size(style.widthDp.dp, style.heightDp.dp)
            .clip(shape)
            .background(style.backgroundColor.toComposeColor().copy(alpha = style.opacity))
            .border(style.borderWidthDp.dp, style.borderColor.toComposeColor(), shape),
        contentAlignment = Alignment.Center,
    ) {
        if (clockStyle == ClockStyle.DIGITAL) {
            val fmt = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }
            Text(
                text = fmt.format(now),
                style = TextStyle(
                    color = style.foregroundColor.toComposeColor(),
                    fontSize = style.fontSizeSp.sp,
                    fontFamily = fontFamilyFor(style.font),
                ),
            )
        } else {
            AnalogClockFace(now, style)
        }
    }
}

@Composable
private fun AnalogClockFace(now: Date, style: WidgetStyle) {
    val cal = remember { java.util.Calendar.getInstance() }
    cal.time = now
    val hour = cal.get(java.util.Calendar.HOUR)
    val minute = cal.get(java.util.Calendar.MINUTE)
    val fg = style.foregroundColor.toComposeColor()

    Canvas(modifier = Modifier.size(style.widthDp.dp, style.heightDp.dp)) {
        val center = Offset(size.width / 2, size.height / 2)
        val radius = size.minDimension / 2 * 0.8f

        val minuteAngle = Math.toRadians((minute * 6 - 90).toDouble())
        drawLine(
            color = fg,
            start = center,
            end = Offset(
                center.x + (radius * 0.85f * cos(minuteAngle)).toFloat(),
                center.y + (radius * 0.85f * sin(minuteAngle)).toFloat(),
            ),
            strokeWidth = 6f,
            cap = StrokeCap.Round,
        )

        val hourAngle = Math.toRadians(((hour * 30) + (minute / 2) - 90).toDouble())
        drawLine(
            color = fg,
            start = center,
            end = Offset(
                center.x + (radius * 0.55f * cos(hourAngle)).toFloat(),
                center.y + (radius * 0.55f * sin(hourAngle)).toFloat(),
            ),
            strokeWidth = 9f,
            cap = StrokeCap.Round,
        )

        drawCircle(color = fg, radius = radius, center = center, style = Stroke(width = 4f))
    }
}

@Composable
private fun LaunchedEffectTick(onTick: () -> Unit) {
    androidx.compose.runtime.LaunchedEffect(Unit) {
        while (true) {
            onTick()
            delay(1000L)
        }
    }
}
