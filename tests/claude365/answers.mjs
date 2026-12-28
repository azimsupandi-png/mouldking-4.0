export const A1=`Model akan memandu bentuk segi empat, mengangkat lengan, kemudian mengelipkan lampu 3 kali.

\`\`\`
program("Square and lift")
start():
  repeat(4):
    drive(forward, 50, 2)
    drive(right, 50, 0.8)
  note("Lift the arm")
  run(C, 40, 1.5, soft)
  repeat(3):
    light(F, on, 0.5)
    wait(0.5)
  stop(all)
end
\`\`\``;
export const A2=`\`\`\`
program("Square and lift")
start():
  repeat(4):
    drive(forward, 50, 2)
    drive(right, 50, 0.8)
  lift(C, 40, 1.5)
  run(G, 40, 1)
  repeat(3):
    light(F, on, 0.5)
    wait(0.5`;
export const A3=`\`\`\`
program("Fast arm")
start():
  set(speed, 20)
  repeat(3):
    run(C, speed, 0.5)
    run(C, -(speed), 0.5)
    change(speed, 15)
  drive(forward, 150, 2)
  wait_until(tilt(back) or shaken(), 5)
  if(timer() > 10 and not button(A)):
    say(join("Done in ", round(timer())), 2)
  else:
    say("Quick!", 1)
when(tilt(left)):
  light(F, blink, 2)
end
\`\`\``;
