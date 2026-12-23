export function functionCall(label, parameterSlots) {
  // Arguments have already been evaluated left to right. CALL records the
  // stack depth after SET has consumed them.
  return [
    ...[...parameterSlots].reverse().map((slot) => ({ instruction: "SET", arg: slot })),
    { instruction: "CALL", arg: { label } },
  ];
}
