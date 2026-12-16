package android.bluetooth.le;
import java.util.ArrayList;
import java.util.List;
public class AdvertisingSet {
    public final List<byte[]> sent = new ArrayList<>();
    public void setAdvertisingData(AdvertiseData d) { sent.add(d.payload); }
    public int enabledChanges;
    public boolean enabled = true;
    public void enableAdvertising(boolean enable, int duration, int maxExtendedAdvertisingEvents) { enabledChanges++; enabled = enable; }
    public AdvertisingSetParameters params;
    public void setAdvertisingParameters(AdvertisingSetParameters p) { params = p; }
}
