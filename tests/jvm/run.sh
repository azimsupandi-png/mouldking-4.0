#!/bin/bash
# Hub protocol, watchdog and Bluetooth tests (plain Java, stubbed Android): every *Test.java in this folder.
set -e; cd "$(dirname "$0")/../.."; J=app/src/main/java/com/azimsupandi/mk6console; O=$(mktemp -d)
javac -encoding UTF-8 -nowarn -d $O $(find tests/jvm -name '*.java') $J/{Mk6Advertiser,Mk6Crypt,ConnLog,HallProtocol,HubSpec,CrashGuard,HallQueue,OtherSenderCheck,HallRetry,HallPosAsk,LegoProtocol,HapticGate,MiProtocol,PhoneLink}.java
for t in $(find tests/jvm -name '*Test.java' | sort); do java -cp $O com.azimsupandi.mk6console.$(basename $t .java); done
