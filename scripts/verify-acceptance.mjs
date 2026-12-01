/**
 * Совместимость: раньше npm run verify указывал сюда.
 * Теперь это тонкая обёртка над единым scripts/verify.mjs без рекурсии spawn.
 */
import './verify.mjs'
