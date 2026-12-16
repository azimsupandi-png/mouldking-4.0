package com.azimsupandi.mk6console;

/**
 * When the first connection to an H4.0 / H6.0 hub fails, try again quietly before showing an error
 * (idea from nordicsemi Android-BLE-Library, BSD-3: connect requests with retries and a delay; our own code).
 * Android often fails a first GATT connection with status 133 (GATT_ERROR, the stack was busy) and
 * a second try a moment later, after gatt.close(), usually works. A link that drops after it was up
 * is not handled here (the page reconnects it). No Android classes, so the JVM tests can run it.
 */
final class HallRetry {
    /** Quiet retries before "Could not connect" is shown. */
    static final int MAX_RETRIES = 2;

    static final int GATT_ERROR = 133;          // 0x85: the usual "it just failed" status
    static final int CONN_TIMEOUT = 8;          // 0x08: the hub did not answer in time
    static final int CONN_FAIL_ESTABLISH = 62;  // 0x3E: the link could not be set up
    static final int GATT_CONNECTION_TIMEOUT = 147; // 0x93: newer Android's connect timeout

    private HallRetry() {}

    /** Statuses worth one more quiet try: busy stack or a link that did not come up in time. */
    static boolean retryable(int status) {
        return status == GATT_ERROR || status == CONN_TIMEOUT || status == CONN_FAIL_ESTABLISH
                || status == GATT_CONNECTION_TIMEOUT;
    }

    /**
     * @param status the GATT status of the failed first connection
     * @param done quiet retries already made
     * @return ms to wait before the next try, or -1 to stop and show the error
     */
    static long delay(int status, int done) {
        if (done < 0 || done >= MAX_RETRIES || !retryable(status)) return -1;
        return done == 0 ? 1000L : 1500L;
    }
}
