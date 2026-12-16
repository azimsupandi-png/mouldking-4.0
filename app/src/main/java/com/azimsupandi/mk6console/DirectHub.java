package com.azimsupandi.mk6console;

/**
 * Build 273: a hub the app keeps a Bluetooth connection to (Mould King H4.0 / H6.0, see {@link HallHub},
 * or a LEGO Powered Up / Control+ hub, see {@link LegoHub}). {@link HubLink} drives both the same way.
 */
interface DirectHub {
    int CONNECTING = 0;
    int ACTIVE = 1;
    int CLOSED = 2;

    interface Listener {
        /** @param msg short reason when the state is CLOSED because of a problem, else null */
        void onState(DirectHub hub, int state, String msg);

        /** Which ports have a smart motor (one that knows where it is). */
        void onSmartPorts(DirectHub hub, boolean[] smart);

        /** Where a port's smart motor is, in the hub's position units (answer to requestPosition). */
        void onPosition(DirectHub hub, int port, long ticks);
    }

    void connect();
    void close();
    /** New values for every port, -1..1. */
    void update(float[] v);
    void setIdle(boolean on);
    boolean isMoving();
    boolean isLinked();
    long sent();
    void panic(java.util.function.LongConsumer sleep);
    void zero(int port);
    void requestPosition(int port);
    /** Servo {lo, hi, speed %, centre} and end stops {hi, lo} per port in position units, null = off. */
    void configure(double[][] servoCfg, int[][] endCfg);
    void setStallMode(int mode);
}
