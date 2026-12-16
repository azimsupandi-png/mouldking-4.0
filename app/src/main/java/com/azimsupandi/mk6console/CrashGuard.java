package com.azimsupandi.mk6console;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Last line of defence when the app itself dies (idea from esphome-mould-king, which keeps sending
 * the stop telegram when its main loop stalls, and from ACRA, which keeps the crash report for the
 * next start; no code from either). On an uncaught exception every hub is sent neutral first, then a
 * short report is saved to a small file, then the previous handler runs (Android's own, which ends
 * the app). The next start reads the report once (see {@link #take}) and shows it in the Error log.
 * No Android classes, so the JVM tests can run it.
 */
final class CrashGuard {
    /** At most this much of a report is kept (the file stays small). */
    static final int MAX_CHARS = 4000;

    private CrashGuard() {}

    /** A short report: when, which thread, the exception and the first lines of its stack trace. */
    static String report(Thread t, Throwable e, long wallMs) {
        StringWriter sw = new StringWriter();
        if (e != null) e.printStackTrace(new PrintWriter(sw));
        String when = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date(wallMs));
        String head = e == null ? "unknown" : e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "");
        String s = "App crash " + when + " (thread " + (t != null ? t.getName() : "?") + "): " + head + "\n" + sw;
        return s.length() > MAX_CHARS ? s.substring(0, MAX_CHARS) : s;
    }

    /**
     * The handler to install with Thread.setDefaultUncaughtExceptionHandler.
     * @param stopAll sends neutral to every hub; must be quick (it is given no more than a few hundred ms)
     * @param file where the report is kept until the next start
     * @param prev the handler that was installed before (Android's), run last; may be null
     */
    static Thread.UncaughtExceptionHandler handler(Runnable stopAll, File file, Thread.UncaughtExceptionHandler prev) {
        final AtomicBoolean busy = new AtomicBoolean();
        return (t, e) -> {
            // a second crash while this one is handled (in stopAll, say) goes straight to Android's handler
            if (busy.compareAndSet(false, true)) {
                try {
                    stopAll.run();
                } catch (Throwable ignored) {
                }
                try {
                    save(file, report(t, e, System.currentTimeMillis()));
                } catch (Throwable ignored) {
                }
            }
            if (prev != null) prev.uncaughtException(t, e);
        };
    }

    /** Keeps one note for the next start (a newer note replaces an older one). */
    static boolean save(File file, String text) {
        if (file == null || text == null) return false;
        String s = text.length() > MAX_CHARS ? text.substring(0, MAX_CHARS) : text;
        try (OutputStream os = new FileOutputStream(file)) {
            os.write(s.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    /** The saved note, once: it is deleted when read. Null when there is none. */
    static String take(File file) {
        if (file == null || !file.isFile()) return null;
        String s = null;
        try (InputStream in = new FileInputStream(file)) {
            byte[] buf = new byte[MAX_CHARS * 4];
            int n = 0, r;
            while (n < buf.length && (r = in.read(buf, n, buf.length - n)) > 0) n += r;
            s = new String(buf, 0, n, StandardCharsets.UTF_8);
        } catch (IOException | RuntimeException ignored) {
        }
        //noinspection ResultOfMethodCallIgnored
        file.delete();
        return s == null || s.trim().isEmpty() ? null : s;
    }

    /** First line of a note, for the Error log (the whole note goes to the connection log). */
    static String firstLine(String note) {
        if (note == null) return "";
        int i = note.indexOf('\n');
        return (i < 0 ? note : note.substring(0, i)).trim();
    }
}
