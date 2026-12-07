package com.yulia.ansearch.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.yulia.ansearch.ui.components.toComposeColor
import com.yulia.ansearch.ui.theme.AppTheme

/** Заглушка окна ИИ-ассистента (как src/ui/ai.html в Windows-версии) — подключение модели добавим отдельным шагом. */
@Composable
fun AiScreen(theme: AppTheme) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(theme.backgroundColor.toComposeColor())
            .padding(20.dp),
    ) {
        Text("ИИ-ассистент", color = theme.textColor.toComposeColor(), fontSize = androidx.compose.ui.unit.TextUnit(22f, androidx.compose.ui.unit.TextUnitType.Sp))
        Text(
            "Пока это заглушка — подключение к модели сделаем следующим шагом.",
            color = theme.textColor.toComposeColor(),
            modifier = Modifier.padding(top = 12.dp),
        )
    }
}
