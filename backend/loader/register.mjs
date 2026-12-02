/**
 * Подключает загрузчик TypeScript для Node: общие модули из ../shared
 * написаны на TS с импортами без расширений и алиасом @shared/.
 * Использование: node --import ./loader/register.mjs --experimental-strip-types ...
 */
import { register } from 'node:module'

register('./ts-shim.mjs', import.meta.url)
