export function faces(data: FormData, role: "actor" | "defender") {
  return data.has(role) ? { initialRoll: Number(data.get(role)),
    additionalRoll: data.has(role + "extra") ? Number(data.get(role + "extra")) : undefined } : undefined;
}
