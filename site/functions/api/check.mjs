// The function behind the tools on bloodydocs.com: https://bloodydocs.com/tools.
// Published as /api/check. See the README beside this folder.
import { makeHandler } from './_check/handler.mjs';

const handle = makeHandler();

export const config = { maxDuration: 30 };

export default { fetch: handle };
