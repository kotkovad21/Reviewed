// Pravidla pro nové heslo (stejná jako na backendu v UzivatelService.zkontrolujDelkuHesla).
// Hesla se ukládají jako BCrypt, který bere nejvýše 72 bajtů; znak s diakritikou zabírá 2 bajty.
export const PASSWORD_MIN_CHARS = 6
export const PASSWORD_MAX_BYTES = 72

// Vrací text chyby, nebo null, když je heslo v pořádku
export function passwordError(heslo) {
  if (!heslo || heslo.length < PASSWORD_MIN_CHARS) {
    return `Heslo musí mít alespoň ${PASSWORD_MIN_CHARS} znaků.`
  }
  if (new TextEncoder().encode(heslo).length > PASSWORD_MAX_BYTES) {
    return `Heslo je příliš dlouhé (nejvýše ${PASSWORD_MAX_BYTES} bajtů, znaky s diakritikou zabírají 2).`
  }
  return null
}
