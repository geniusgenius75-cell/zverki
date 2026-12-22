import JSZip from 'jszip';
import type { CycleConfig } from './linkGenerator';
import { getGradleAndManifestFiles, type ProjectFile } from './androidFilesGradle';
import { getKotlinCoreFiles } from './androidFilesKotlin';

export type { ProjectFile };

function getMainActivityFile(): ProjectFile {
  return {
    path: 'app/src/main/java/ru/zverki/app/MainActivity.kt',
    label: 'MainActivity.kt',
    language: 'kotlin',
    description: 'Минималистичный интерфейс Jetpack Compose с циклом и историей',
    content: `package ru.zverki.app

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.BorderStroke
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.delay
import ru.zverki.app.ui.theme.BrandViolet
import ru.zverki.app.ui.theme.BrandVioletSoft
import ru.zverki.app.ui.theme.CanvasBg
import ru.zverki.app.ui.theme.Hairline
import ru.zverki.app.ui.theme.InkMuted
import ru.zverki.app.ui.theme.InkPrimary
import ru.zverki.app.ui.theme.SurfaceWhite
import ru.zverki.app.ui.theme.ZverkiTheme
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            ZverkiTheme {
                ZverkiApp(activity = this)
            }
        }
    }
}

@Composable
private fun ZverkiApp(activity: ComponentActivity) {
    val context = LocalContext.current
    val prefs = remember { CyclePreferences(context) }
    var config by remember { mutableStateOf(prefs.loadConfig()) }
    var history by remember { mutableStateOf(prefs.loadHistory()) }
    var usedCodes by remember { mutableStateOf(prefs.loadUsedCodes()) }
    var isRunning by remember { mutableStateOf(false) }
    var secondsLeft by remember { mutableIntStateOf(config.intervalSeconds) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var sessionCount by remember { mutableIntStateOf(0) }

    val notificationPermission = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { }

    DisposableEffect(isRunning, config.keepScreenOn) {
        if (isRunning && config.keepScreenOn) {
            activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        onDispose {
            activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    fun generateAndOpenNext() {
        val nextCode = LinkGenerator.generateUniqueCode(usedCodes)
        val url = LinkGenerator.buildUrl(nextCode, config)
        val nextIteration = (history.maxOfOrNull { it.iteration } ?: 0) + 1
        val entry = PetLinkEntry(
            petCode = nextCode,
            url = url,
            iteration = nextIteration,
            timestampMs = System.currentTimeMillis()
        )
        usedCodes = usedCodes.toMutableSet().apply { add(nextCode) }
        history = listOf(entry) + history
        sessionCount += 1
        prefs.appendEntry(entry, usedCodes, history)

        TimerNotificationService.openLink(
            context = context,
            url = url,
            targetPackage = config.targetPackage,
            browserFallback = config.browserFallback
        )
    }

    fun startNotification(latestUrl: String) {
        val serviceIntent = Intent(context, TimerNotificationService::class.java).apply {
            putExtra(TimerNotificationService.EXTRA_COUNT, sessionCount)
            putExtra(TimerNotificationService.EXTRA_SECONDS_LEFT, secondsLeft)
            putExtra(TimerNotificationService.EXTRA_URL, latestUrl)
            putExtra(TimerNotificationService.EXTRA_PACKAGE, config.targetPackage)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(context, serviceIntent)
        } else {
            context.startService(serviceIntent)
        }
    }

    fun stopNotification() {
        val stopIntent = Intent(context, TimerNotificationService::class.java).apply {
            action = TimerNotificationService.ACTION_STOP
        }
        context.startService(stopIntent)
    }

    LaunchedEffect(isRunning, config.intervalSeconds, config.maxIterations) {
        if (!isRunning) {
            stopNotification()
            return@LaunchedEffect
        }
        secondsLeft = config.intervalSeconds
        while (isRunning) {
            val latest = history.firstOrNull()?.url.orEmpty()
            startNotification(latest)
            delay(1000L)
            if (secondsLeft > 1) {
                secondsLeft -= 1
            } else {
                generateAndOpenNext()
                if (config.maxIterations > 0 && sessionCount >= config.maxIterations) {
                    isRunning = false
                    stopNotification()
                } else {
                    secondsLeft = config.intervalSeconds
                }
            }
        }
    }

    Scaffold(
        containerColor = SurfaceWhite,
        topBar = {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SurfaceWhite)
                    .statusBarsPadding()
                    .padding(horizontal = 24.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "Зверьки",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = InkPrimary
                )
                Text(
                    text = "Уникальных: \${usedCodes.size}",
                    fontSize = 13.sp,
                    color = InkMuted
                )
            }
        },
        bottomBar = {
            Column {
                HorizontalDivider(color = Hairline)
                NavigationBar(
                    containerColor = SurfaceWhite,
                    tonalElevation = 0.dp
                ) {
                    val items = listOf(
                        Triple(0, "Цикл", Icons.Rounded.PlayArrow),
                        Triple(1, "История", Icons.Rounded.History),
                        Triple(2, "Настройки", Icons.Rounded.Settings)
                    )
                    items.forEach { (index, label, icon) ->
                        val selected = selectedTab == index
                        NavigationBarItem(
                            selected = selected,
                            onClick = { selectedTab = index },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label, maxLines = 1) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = BrandViolet,
                                selectedTextColor = BrandViolet,
                                indicatorColor = BrandVioletSoft,
                                unselectedIconColor = InkMuted,
                                unselectedTextColor = InkMuted
                            )
                        )
                    }
                }
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(SurfaceWhite)
                .padding(padding)
        ) {
            when (selectedTab) {
                0 -> CycleScreen(
                    config = config,
                    isRunning = isRunning,
                    secondsLeft = secondsLeft,
                    sessionCount = sessionCount,
                    latestEntry = history.firstOrNull(),
                    onToggleCycle = {
                        if (!isRunning) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                ContextCompat.checkSelfPermission(
                                    context,
                                    Manifest.permission.POST_NOTIFICATIONS
                                ) != PackageManager.PERMISSION_GRANTED
                            ) {
                                notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                            sessionCount = 0
                            generateAndOpenNext()
                            secondsLeft = config.intervalSeconds
                            isRunning = true
                        } else {
                            isRunning = false
                            stopNotification()
                        }
                    },
                    onCreateOne = { generateAndOpenNext() },
                    onOpenEntry = { entry ->
                        TimerNotificationService.openLink(
                            context,
                            entry.url,
                            config.targetPackage,
                            config.browserFallback
                        )
                    },
                    onCopy = { url -> copyToClipboard(context, url) }
                )

                1 -> HistoryScreen(
                    history = history,
                    onOpen = { entry ->
                        TimerNotificationService.openLink(
                            context,
                            entry.url,
                            config.targetPackage,
                            config.browserFallback
                        )
                    },
                    onCopy = { entry -> copyToClipboard(context, entry.url) },
                    onClear = {
                        prefs.clearHistory()
                        usedCodes = mutableSetOf()
                        history = emptyList()
                        sessionCount = 0
                    }
                )

                2 -> SettingsScreen(
                    config = config,
                    onUpdate = { updated ->
                        config = updated
                        prefs.saveConfig(updated)
                        if (!isRunning) {
                            secondsLeft = updated.intervalSeconds
                        }
                    }
                )
            }
        }
    }
}

private fun formatShortCode(petCode: String): String {
    val clean = petCode.trim()
    return if (clean.length <= 13) clean else "\${clean.take(8)}…\${clean.takeLast(4)}"
}

@Composable
private fun CycleScreen(
    config: PetLinkConfig,
    isRunning: Boolean,
    secondsLeft: Int,
    sessionCount: Int,
    latestEntry: PetLinkEntry?,
    onToggleCycle: () -> Unit,
    onCreateOne: () -> Unit,
    onOpenEntry: (PetLinkEntry) -> Unit,
    onCopy: (String) -> Unit
) {
    val formatter = remember { SimpleDateFormat("HH:mm:ss", Locale("ru")) }
    val progress = if (isRunning) {
        (1f - secondsLeft.toFloat() / config.intervalSeconds.coerceAtLeast(1)).coerceIn(0f, 1f)
    } else {
        0f
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        if (isRunning) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(InkPrimary)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "Цикл активен · #$sessionCount · $secondsLeft с",
                    fontSize = 12.sp,
                    color = Color.White,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )
                TextButton(
                    onClick = onToggleCycle,
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color.White.copy(alpha = 0.16f))
                        .height(28.dp)
                ) {
                    Text(
                        text = "Стоп",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color.White
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(28.dp))
                .background(CanvasBg)
                .padding(horizontal = 20.dp, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Image(
                painter = painterResource(id = R.drawable.mascot_lemur),
                contentDescription = "Маскот приложения Зверьки",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(148.dp)
                    .clip(RoundedCornerShape(30.dp))
                    .border(1.dp, Hairline, RoundedCornerShape(30.dp))
            )

            Spacer(modifier = Modifier.height(16.dp))

            Text(
                text = if (isRunning) "Автоматический цикл" else "Готово к запуску",
                fontSize = 21.sp,
                fontWeight = FontWeight.Bold,
                color = InkPrimary,
                textAlign = TextAlign.Center
            )

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = if (isRunning) {
                    "За сессию: $sessionCount · Далее через $secondsLeft с"
                } else {
                    "Интервал \${config.intervalSeconds} с · UUID v4 без повторов"
                },
                fontSize = 14.sp,
                color = InkMuted,
                textAlign = TextAlign.Center
            )

            Spacer(modifier = Modifier.height(16.dp))

            LinearProgressIndicator(
                progress = { progress },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp)),
                color = BrandViolet,
                trackColor = Color(0xFFE8E2F4),
                strokeCap = StrokeCap.Round
            )

            Spacer(modifier = Modifier.height(20.dp))

            Button(
                onClick = onToggleCycle,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isRunning) InkPrimary else BrandViolet
                )
            ) {
                Icon(
                    imageVector = if (isRunning) Icons.Rounded.Stop else Icons.Rounded.PlayArrow,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = if (isRunning) "Остановить цикл" else "Автоматический цикл",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            OutlinedButton(
                onClick = onCreateOne,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(46.dp),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, Color(0xFFDDD8E9)),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = SurfaceWhite,
                    contentColor = InkPrimary
                )
            ) {
                Icon(
                    imageVector = Icons.Rounded.OpenInNew,
                    contentDescription = null,
                    tint = BrandViolet,
                    modifier = Modifier.size(17.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Создать одну ссылку",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(SurfaceWhite)
                    .border(1.dp, Hairline, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (latestEntry != null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "#\${latestEntry.iteration} · \${formatter.format(Date(latestEntry.timestampMs))}",
                            fontSize = 12.sp,
                            color = InkMuted
                        )
                        Row {
                            IconButton(
                                onClick = { onCopy(latestEntry.url) },
                                modifier = Modifier.size(30.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.ContentCopy,
                                    contentDescription = "Скопировать последнюю ссылку",
                                    tint = InkMuted,
                                    modifier = Modifier.size(15.dp)
                                )
                            }
                            IconButton(
                                onClick = { onOpenEntry(latestEntry) },
                                modifier = Modifier.size(30.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.OpenInNew,
                                    contentDescription = "Открыть последнюю ссылку",
                                    tint = BrandViolet,
                                    modifier = Modifier.size(15.dp)
                                )
                            }
                        }
                    }
                    Text(
                        text = formatShortCode(latestEntry.petCode),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                        fontFamily = FontFamily.Monospace,
                        color = BrandViolet,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = latestEntry.url,
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        color = InkMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                } else {
                    Text(
                        text = "Нажмите «Автоматический цикл», чтобы создать первую ссылку.",
                        fontSize = 12.sp,
                        color = InkMuted,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun HistoryScreen(
    history: List<PetLinkEntry>,
    onOpen: (PetLinkEntry) -> Unit,
    onCopy: (PetLinkEntry) -> Unit,
    onClear: () -> Unit
) {
    val formatter = remember { SimpleDateFormat("HH:mm:ss", Locale("ru")) }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Всего записей: \${history.size}",
                fontSize = 14.sp,
                color = InkMuted
            )
            if (history.isNotEmpty()) {
                OutlinedButton(onClick = onClear) {
                    Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Очистить")
                }
            }
        }

        if (history.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(
                    text = "Пока нет сгенерированных ссылок",
                    color = InkMuted,
                    fontSize = 15.sp
                )
            }
        } else {
            LazyColumn(modifier = Modifier.fillMaxSize()) {
                items(history, key = { it.petCode }) { item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(SurfaceWhite)
                            .padding(horizontal = 20.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "#\${item.iteration} · \${formatter.format(Date(item.timestampMs))}",
                                fontSize = 12.sp,
                                color = InkMuted
                            )
                            Text(
                                text = item.petCode,
                                fontSize = 13.sp,
                                fontFamily = FontFamily.Monospace,
                                color = InkPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Row {
                            IconButton(onClick = { onCopy(item) }) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "Копировать", tint = InkMuted)
                            }
                            IconButton(onClick = { onOpen(item) }) {
                                Icon(Icons.Rounded.OpenInNew, contentDescription = "Открыть", tint = BrandViolet)
                            }
                        }
                    }
                    HorizontalDivider(color = Hairline)
                }
            }
        }
    }
}

@Composable
private fun SettingsScreen(
    config: PetLinkConfig,
    onUpdate: (PetLinkConfig) -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(SurfaceWhite)
                    .border(1.dp, Hairline, RoundedCornerShape(20.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Интервал между открытиями: \${config.intervalSeconds} с",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = InkPrimary
                )
                Slider(
                    value = config.intervalSeconds.toFloat(),
                    onValueChange = { onUpdate(config.copy(intervalSeconds = it.toInt())) },
                    valueRange = 2f..60f,
                    colors = SliderDefaults.colors(
                        thumbColor = BrandViolet,
                        activeTrackColor = BrandViolet
                    )
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Не выключать экран", fontWeight = FontWeight.Medium, color = InkPrimary)
                        Text("Удобно, когда цикл запущен перед собой", fontSize = 12.sp, color = InkMuted)
                    }
                    Switch(
                        checked = config.keepScreenOn,
                        onCheckedChange = { onUpdate(config.copy(keepScreenOn = it)) }
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Открывать в браузере, если нет приложения", fontWeight = FontWeight.Medium, color = InkPrimary)
                        Text("Резервный переход при отсутствии пакета", fontSize = 12.sp, color = InkMuted)
                    }
                    Switch(
                        checked = config.browserFallback,
                        onCheckedChange = { onUpdate(config.copy(browserFallback = it)) }
                    )
                }
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(SurfaceWhite)
                    .border(1.dp, Hairline, RoundedCornerShape(20.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Шаблон ссылки", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = InkPrimary)
                OutlinedTextField(
                    value = config.baseUrl,
                    onValueChange = { onUpdate(config.copy(baseUrl = it)) },
                    label = { Text("Базовый URL") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = config.utmCampaign,
                    onValueChange = { onUpdate(config.copy(utmCampaign = it)) },
                    label = { Text("utm_campaign") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = config.utmContent,
                    onValueChange = { onUpdate(config.copy(utmContent = it)) },
                    label = { Text("utm_content") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = config.utmMedium,
                    onValueChange = { onUpdate(config.copy(utmMedium = it)) },
                    label = { Text("utm_medium") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = config.targetPackage,
                    onValueChange = { onUpdate(config.copy(targetPackage = it)) },
                    label = { Text("Пакет приложения (Яндекс Маркет)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

private fun copyToClipboard(context: Context, text: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    clipboard.setPrimaryClip(ClipData.newPlainText("Зверьки", text))
    Toast.makeText(context, "Ссылка скопирована", Toast.LENGTH_SHORT).show()
}
`,
  };
}

function getReadmeFile(config: CycleConfig): ProjectFile {
  return {
    path: 'README.md',
    label: 'README.md',
    language: 'markdown',
    description: 'Пошаговая инструкция по сборке в Android Studio',
    content: `# Зверьки — проект для Android Studio

Готовый проект на **Kotlin + Jetpack Compose + Material 3** с вашим маскотом (лемур в папке \`app/src/main/res/drawable/mascot_lemur.png\` и иконке \`ic_launcher.png\`).

## Что внутри
- **Генератор без повторов** (\`LinkGenerator.kt\`) — создаёт уникальные UUID v4 и сохраняет использованные коды в \`SharedPreferences\`.
- **Интервал и настройки** (\`CyclePreferences.kt\`) — базовый URL (\`${config.baseUrl}\`), UTM-параметры, интервал (${config.intervalSeconds} с), пакет \`${config.targetPackage || 'ru.beru.android'}\`.
- **Foreground-уведомление** (\`TimerNotificationService.kt\`) — показывает счётчик, обратный отсчёт и кнопки «Открыть сейчас» и «Остановить».
- **Минималистичный интерфейс** (\`MainActivity.kt\`) — три вкладки: «Цикл», «История», «Настройки».

## Как открыть и собрать APK
1. Распакуйте архив \`zverki-android-studio.zip\` в любую папку без кириллицы в пути (например, \`C:\\Projects\\Zverki\`).
2. Откройте **Android Studio** (Ladybug / Meerkat или новее) → **Open** → выберите папку с файлом \`settings.gradle.kts\`.
3. Дождитесь окончания синхронизации Gradle (**Sync Project with Gradle Files**).
4. Подключите Android-смартфон по USB (с включённой отладкой) или выберите эмулятор и нажмите **Run ▶**.
5. Для сборки готового APK: меню **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Важно про Android и ссылки
- На Android 10+ система ограничивает скрытый запуск других приложений из фона, поэтому цикл стабильно работает с активным экраном (опция «Не выключать экран» включена по умолчанию) и постоянным уведомлением для управления.
- Приложение формирует новые уникальные UUID v4 для параметра \`pet_code\`. Принимает ли конкретный случайный код сервер Яндекс Маркета, зависит исключительно от его внутренней проверки действительных кодов.
`,
  };
}

export function buildAndroidProjectFiles(config: CycleConfig): ProjectFile[] {
  return [
    ...getGradleAndManifestFiles(config),
    ...getKotlinCoreFiles(config),
    getMainActivityFile(),
    getReadmeFile(config),
  ];
}

export async function downloadAndroidStudioZip(
  config: CycleConfig,
  mascotImageUrl = '/assets/aistudio/405_d14e0dc4.png'
): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('Zverki');
  if (!root) {
    throw new Error('Не удалось создать структуру архива');
  }

  const files = buildAndroidProjectFiles(config);
  for (const file of files) {
    root.file(file.path, file.content);
  }

  try {
    const response = await fetch(mascotImageUrl);
    if (response.ok) {
      const blob = await response.blob();
      const buffer = await blob.arrayBuffer();
      root.file('app/src/main/res/drawable/mascot_lemur.png', buffer);
      root.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', buffer);
    }
  } catch {
    // Archive still downloads cleanly with all Kotlin and Gradle files if asset fetch fails.
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'zverki-android-studio.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
