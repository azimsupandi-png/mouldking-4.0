package com.azimsupandi.mk6console;

/**
 * Build 273: a hub the app keeps a Bluetooth connection to (Mould King H4.0 / H6.0, see {@link HallHub},
 * or a LEGO Powered Up / Control+ hub, see {@link LegoHub}, or (build 309) a Xiaomi Mi Robot Builder, see {@link MiHub}).
 * {@link HubLink} drives them all the same way.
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
         * "stall" (a motor on port is stuck, that port was stopped).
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
    /** Build 292: LEGO hubs: turn the motor slowly each way until it stops, to find the ends (-1 stops it). */
    default void findEnds(int port) {}
    /** Build 309: Mi Robot Builder: a one-second drive test that shows which drive reading the robot follows. */
    default boolean test() { return false; }
    /** Build 310: Mi Robot Builder port test: turn motor id (1-4) a quarter turn, dir 1 / -1; dir 0 stops it. */
    default boolean motorTest(int id, int dir) { return false; }
    /** Build 312: Mi Robot Builder: send a message the user typed as hex (blocked groups refused). */
    default boolean sendRaw(String hex) { return false; }
    /** Build 330: Mi Robot Builder: play one of the hub's own sounds (1..63); works while driving. */
    default boolean sound(int n) { return false; }
    /** Build 330: Mi Robot Builder: speaker volume 0..15. */
    default boolean volume(int v) { return false; }
    /** Build 331: Mi Robot Builder: play a tune as a short program (MiProtocol steps); ms until done, -1 no, -2 moving. */
    default int tune(int[] steps, int tenths) { return -1; }
    /** Servo {lo, hi, speed %, centre} and end stops {hi, lo} per port in position units, null = off. */
    void configure(double[][] servoCfg, int[][] endCfg);
    void setStallMode(int mode);

    /** Build 280: what the hub reports about itself (battery, signal, motors found, speed, tilt...) as JSON text. */
    default String info() { return "{}"; }

    /** Build 280: options from the app (LEGO: constant-speed ports, stall guard, tip-over limit). */
    default void options(org.json.JSONObject o, int hubIndex) {}

    /** Build 280: store a new name in the hub itself (LEGO hubs), shown when the phone looks for hubs. */
    default boolean rename(String name) { return false; }
}
