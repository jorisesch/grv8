// Every controller GRV-8 knows. A driver class has:
//   static label, static find(access) -> ports or null,
//   new Driver(host, ports, { sysex, pickup }), open(), close(), refresh(), id
// To add a controller, write drivers/<name>.js on the model of launchkey-mk4.js and list it here.

import { LaunchkeyMk4 } from './launchkey-mk4.js';

export const DRIVERS = [LaunchkeyMk4];
