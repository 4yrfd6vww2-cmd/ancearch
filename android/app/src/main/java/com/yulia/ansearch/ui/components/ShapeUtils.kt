package com.yulia.ansearch.ui.components

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.CutCornerShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.yulia.ansearch.ui.theme.FontChoice
import com.yulia.ansearch.ui.theme.ShapeType
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.font.FontFamily

fun Long.toComposeColor(): Color = Color(this)

fun shapeFor(type: ShapeType, cornerRadius: Dp, heightDp: Dp): Shape = when (type) {
    ShapeType.CIRCLE -> CircleShape
    ShapeType.SQUARE -> RoundedCornerShape(0.dp)
    ShapeType.ROUNDED -> RoundedCornerShape(cornerRadius)
    ShapeType.PILL -> RoundedCornerShape(heightDp / 2)
    ShapeType.HEXAGON -> CutCornerShape(cornerRadius)
}

fun fontFamilyFor(choice: FontChoice): FontFamily = when (choice) {
    FontChoice.DEFAULT -> FontFamily.Default
    FontChoice.SERIF -> FontFamily.Serif
    FontChoice.MONOSPACE -> FontFamily.Monospace
    FontChoice.CURSIVE -> FontFamily.Cursive
    FontChoice.CONDENSED -> FontFamily.SansSerif
}
