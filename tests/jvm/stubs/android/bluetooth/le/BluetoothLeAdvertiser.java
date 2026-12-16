package android.bluetooth.le;
import java.util.ArrayList;
import java.util.List;
public class BluetoothLeAdvertiser {
    public final List<AdvertisingSetCallback> started = new ArrayList<>();
    public final List<AdvertisingSetCallback> stopped = new ArrayList<>();
    /** The first advertising data of each started set (the connect telegram for the primary set). */
    public final List<byte[]> startData = new ArrayList<>();
    public void startAdvertisingSet(AdvertisingSetParameters p, AdvertiseData d, Object a, Object b, Object c, AdvertisingSetCallback cb) { started.add(cb); startData.add(d == null ? null : d.payload); }
    public void stopAdvertisingSet(AdvertisingSetCallback cb) { stopped.add(cb); }
}
