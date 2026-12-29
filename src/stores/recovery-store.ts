import { createAutosave } from "../services/persistence/autosave";
import { recoveryDatabase } from "../services/persistence/database";
import { encounterStore } from "./encounter-store";

export const autosave = createAutosave(encounterStore, recoveryDatabase());
