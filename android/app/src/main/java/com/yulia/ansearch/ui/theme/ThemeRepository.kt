package com.yulia.ansearch.ui.theme

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

private val Context.dataStore by preferencesDataStore(name = "ansearch_theme")
private val THEME_KEY = stringPreferencesKey("theme_json")

private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

/**
 * Единое хранилище темы/кастомизации. Любой экран читает Flow<AppTheme> и мгновенно
 * перерисовывается при изменении — так настройка часов на главном экране сразу видна
 * везде, включая сам экран настроек.
 */
class ThemeRepository(private val context: Context) {

    val theme: Flow<AppTheme> = context.dataStore.data.map { prefs ->
        val raw = prefs[THEME_KEY]
        if (raw == null) AppTheme() else try {
            json.decodeFromString(AppTheme.serializer(), raw)
        } catch (e: Exception) {
            AppTheme()
        }
    }

    suspend fun update(transform: (AppTheme) -> AppTheme) {
        context.dataStore.edit { prefs ->
            val current = prefs[THEME_KEY]?.let {
                try { json.decodeFromString(AppTheme.serializer(), it) } catch (e: Exception) { AppTheme() }
            } ?: AppTheme()
            prefs[THEME_KEY] = json.encodeToString(transform(current))
        }
    }

    suspend fun resetToDefault() {
        context.dataStore.edit { prefs ->
            prefs[THEME_KEY] = json.encodeToString(AppTheme())
        }
    }
}
