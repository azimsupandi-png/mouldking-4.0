package com.azimsupandi.mk6console;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;

/**
 * Voice commands: Android's own speech recogniser, English, offline when the speech pack is installed.
 * Results go to the page as JSON: {type: start|partial|final|error|end, text: [alternatives], code}.
 * Everything here runs on the main thread (SpeechRecognizer requires it).
 */
final class VoiceInput {
    interface Sink { void send(String json); }

    private final Activity act;
    private final Sink sink;
    private SpeechRecognizer sr;
    private boolean busy;
    private boolean logged;

    VoiceInput(Activity act, Sink sink) {
        this.act = act;
        this.sink = sink;
    }

    boolean available() {
        return SpeechRecognizer.isRecognitionAvailable(act);
    }

    void start() {
        if (busy) return;
        if (!available()) { out("error", null, -1); return; }
        if (sr == null) {
            sr = SpeechRecognizer.createSpeechRecognizer(act);
            sr.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { out("start", null, 0); }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onError(int code) { busy = false; out("error", null, code); out("end", null, 0); }
                @Override public void onResults(Bundle b) { busy = false; out("final", b, 0); out("end", null, 0); }
                @Override public void onPartialResults(Bundle b) { out("partial", b, 0); }
                @Override public void onEvent(int t, Bundle b) { }
            });
        }
        Intent in = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        in.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        in.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
        in.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        in.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        in.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        in.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, act.getPackageName());
        busy = true;
        if (!logged) { logged = true; ConnLog.add("Voice: speech recogniser started (English, offline preferred)"); }
        try { sr.startListening(in); } catch (RuntimeException e) { busy = false; out("error", null, -2); out("end", null, 0); }
    }

    void stop() {
        if (sr != null && busy) { try { sr.stopListening(); } catch (RuntimeException ignored) { } }
    }

    void close() {
        busy = false;
        if (sr != null) { try { sr.destroy(); } catch (RuntimeException ignored) { } sr = null; }
    }

    private void out(String type, Bundle b, int code) {
        try {
            JSONObject o = new JSONObject();
            o.put("type", type);
            if (code != 0) o.put("code", code);
            if (b != null) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                JSONArray a = new JSONArray();
                if (r != null) for (String s : r) a.put(s);
                o.put("text", a);
            }
            sink.send(o.toString());
        } catch (Exception ignored) {
        }
    }
}
