package fr.manu.installeur

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * Installeur : met à jour les applis de Manu et, si Android refuse,
 * affiche la vraie raison (le message « Application non installée » ne la donne pas).
 */
class MainActivity : Activity() {

    private val base = "https://github.com/manuelbotelho37-commits/coffre/releases/download/applis-android/"
    private val apps = listOf(
        Triple("Coffre", "fr.manu.coffre", "Coffre"),
        Triple("Dépenses", "fr.manu.depenses", "Depenses"),
        Triple("Vente", "fr.manu.vente", "Vente"),
        Triple("Classeur", "fr.manu.classeur", "Classeur"),
        Triple("Quotidien", "fr.manu.quotidien", "Quotidien"),
        Triple("Poker", "fr.manu.poker", "Poker"),
        Triple("Go to Mail", "fr.manu.gotomail", "GoToMail"),
        Triple("Métro Dodo", "fr.manu.metrodo", "MetroDodo"),
        Triple("Caddie", "fr.manu.courses", "Caddie"),
        Triple("Fusion 2248", "fr.manu.fusion", "Fusion"),
        Triple("Paris", "fr.manu.paris", "Paris"),
        Triple("Dossiers PLU", "fr.manu.plu", "PLU"),
        Triple("Mots croisés", "fr.manu.motscroises", "MotsCroises"),
    )
    private val action = "fr.manu.installeur.RESULTAT"
    private lateinit var log: TextView
    private val buttons = mutableListOf<Button>()

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            val status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999)
            val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""
            when (status) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                    @Suppress("DEPRECATION")
                    val confirm = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
                    if (confirm != null) startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
                PackageInstaller.STATUS_SUCCESS -> { add("✅ Mise à jour installée. Tes données sont gardées."); busy(false) }
                else -> {
                    add("❌ Refusé par Android.\nCode : ${statusName(status)}\nRaison : $msg")
                    add("➡️ Fais une capture de cet écran et envoie-la à Claude.")
                    busy(false)
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val gold = Color.parseColor("#D4A94E")
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(28), dp(20), dp(28))
            setBackgroundColor(Color.parseColor("#0c0c0e"))
        }
        col.addView(TextView(this).apply {
            text = "Installeur"
            textSize = 28f; setTextColor(gold); typeface = Typeface.SERIF
            gravity = Gravity.CENTER
        })
        col.addView(TextView(this).apply {
            text = "Touche une appli pour la mettre à jour. Tes données sont gardées."
            textSize = 15f; setTextColor(Color.parseColor("#bbbbbb"))
            setPadding(0, dp(8), 0, dp(16)); gravity = Gravity.CENTER
        })
        for ((label, pkg, apk) in apps) {
            val b = Button(this).apply {
                text = label + versionLabel(pkg)
                isAllCaps = false; textSize = 17f
                setOnClickListener { update(label, pkg, apk) }
            }
            buttons.add(b)
            col.addView(b, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(6) })
        }
        log = TextView(this).apply {
            textSize = 14f; setTextColor(Color.WHITE); setTextIsSelectable(true)
            setPadding(0, dp(20), 0, 0)
        }
        col.addView(log)
        setContentView(ScrollView(this).apply { setBackgroundColor(Color.parseColor("#0c0c0e")); addView(col) })

        val f = IntentFilter(action)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED)
        else @Suppress("UnspecifiedRegisterReceiverFlag") registerReceiver(receiver, f)
    }

    override fun onDestroy() {
        try { unregisterReceiver(receiver) } catch (_: Exception) {}
        super.onDestroy()
    }

    private fun versionLabel(pkg: String): String {
        val p = installed(pkg) ?: return "  (pas installée)"
        return "  (version ${vc(p)})"
    }

    private fun update(label: String, pkg: String, apk: String) {
        if (!packageManager.canRequestPackageInstalls()) {
            add("Autorise d'abord l'Installeur : active « Autoriser » sur l'écran qui s'ouvre, puis reviens ici et touche à nouveau « $label ».")
            try { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) } catch (_: Exception) {}
            return
        }
        busy(true)
        log.text = ""
        add("$label : téléchargement…")
        Thread {
            try {
                val file = download(base + apk + ".apk?t=" + System.currentTimeMillis())
                val info = archiveInfo(file)
                val inst = installed(pkg)
                runOnUiThread {
                    add("Installée : version ${inst?.let { vc(it) } ?: "aucune"}, clé ${inst?.let { certs(it) } ?: "-"}")
                    add("Nouvelle : version ${info?.let { vc(it) } ?: "?"}, clé ${info?.let { certs(it) } ?: "?"}, nom ${info?.packageName ?: "?"}")
                    if (inst != null) {
                        val src = try {
                            if (Build.VERSION.SDK_INT >= 30) packageManager.getInstallSourceInfo(pkg).let { "${it.installingPackageName} / ${if (Build.VERSION.SDK_INT >= 34) it.updateOwnerPackageName else "-"}" }
                            else packageManager.getInstallerPackageName(pkg)
                        } catch (e: Exception) { "?" }
                        add("Installée par : $src")
                    }
                    add("Installation…")
                }
                install(file, pkg)
            } catch (e: Exception) {
                runOnUiThread {
                    add("❌ ${e.javaClass.simpleName} : ${e.message}")
                    add("➡️ Fais une capture de cet écran et envoie-la à Claude.")
                    busy(false)
                }
            }
        }.start()
    }

    private fun install(file: File, pkg: String) {
        val pi = packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(pkg)
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        val id = pi.createSession(params)
        pi.openSession(id).use { s ->
            s.openWrite("app.apk", 0, file.length()).use { out ->
                file.inputStream().use { it.copyTo(out) }
                s.fsync(out)
            }
            val intent = Intent(action).setPackage(packageName)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
            s.commit(PendingIntent.getBroadcast(this, id, intent, flags).intentSender)
        }
    }

    private fun download(url: String): File {
        var u = URL(url)
        var c: HttpURLConnection
        var n = 0
        while (true) {
            c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = false
            c.connectTimeout = 15_000; c.readTimeout = 30_000; c.useCaches = false
            val code = c.responseCode
            if (code in 300..399 && n++ < 5) { u = URL(u, c.getHeaderField("Location")); c.disconnect(); continue }
            if (code != 200) throw Exception("HTTP $code")
            break
        }
        val total = c.contentLengthLong
        val out = File(cacheDir, "maj.apk")
        c.inputStream.use { i -> out.outputStream().use { o -> i.copyTo(o) } }
        c.disconnect()
        if (total > 0 && out.length() != total) throw Exception("téléchargement incomplet (${out.length()} / $total)")
        return out
    }

    @Suppress("DEPRECATION")
    private fun installed(pkg: String): PackageInfo? = try {
        packageManager.getPackageInfo(pkg, PackageManager.GET_SIGNING_CERTIFICATES)
    } catch (e: Exception) { null }

    @Suppress("DEPRECATION")
    private fun archiveInfo(f: File): PackageInfo? =
        packageManager.getPackageArchiveInfo(f.path, PackageManager.GET_SIGNING_CERTIFICATES)

    @Suppress("DEPRECATION")
    private fun vc(p: PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) p.longVersionCode else p.versionCode.toLong()

    private fun certs(p: PackageInfo): String {
        val si = p.signingInfo ?: return "?"
        val sigs = if (si.hasMultipleSigners()) si.apkContentsSigners else si.signingCertificateHistory
        return sigs?.joinToString("+") {
            MessageDigest.getInstance("SHA-256").digest(it.toByteArray()).joinToString("") { b -> "%02X".format(b) }.take(8)
        } ?: "?"
    }

    private fun statusName(s: Int) = when (s) {
        PackageInstaller.STATUS_FAILURE -> "FAILURE"
        PackageInstaller.STATUS_FAILURE_ABORTED -> "ABORTED (annulé)"
        PackageInstaller.STATUS_FAILURE_BLOCKED -> "BLOCKED (bloqué par le téléphone)"
        PackageInstaller.STATUS_FAILURE_CONFLICT -> "CONFLICT (signature ou appli en conflit)"
        PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> "INCOMPATIBLE"
        PackageInstaller.STATUS_FAILURE_INVALID -> "INVALID (fichier refusé)"
        PackageInstaller.STATUS_FAILURE_STORAGE -> "STORAGE (place)"
        else -> s.toString()
    }

    private fun add(t: String) { log.append(t + "\n\n") }
    private fun busy(b: Boolean) = buttons.forEach { it.isEnabled = !b }
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
}
