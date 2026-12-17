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

        /**
         * Build 280: something the hub reports by itself: "button" (the hub's own button was pressed),
         * "tip" (the model tipped past the tilt limit, motors stopped), "tipok" (upright again),
         * "stall" (a motor on port is stuck, that port was stopped). Build 285: "bump" (a hard bump, motors stopped),
         * "bumpok" (every control let go after it), "ends" / "endsfail" (finding a motor's ends worked / did not).
         */
        default void onEvent(DirectHub hub, String kind, int port) {}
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

    /** Build 280: what the hub reports about itself (battery, signal, motors found, speed, tilt...) as JSON text. */
    default String info() { return "{}"; }

    /** Build 280: options from the app (LEGO: constant-speed ports, stall guard, tip-over limit). */
    default void options(org.json.JSONObject o, int hubIndex) {}

    /** Build 280: store a new name in the hub itself (LEGO hubs), shown when the phone looks for hubs. */
    default boolean rename(String name) { return false; }

    /** Build 285: find a smart motor's two ends by itself (LEGO hubs); the answer comes as the event "ends" or "endsfail". */
    default boolean findEnds(int port) { return false; }
}
