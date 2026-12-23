import flow from "./flow/index.js";
import pins from "./pins/index.js";
import consts from "./consts/index.js";
import operations from "./operations.js";
import timeMillis from "./numbers/timeMillis.js";
import timeDelay from "./flow/timeDelay.js";

export default {
  isCategory: true,
  flow, pins, consts, operations,
  time: { isCategory: true, label: "Время", timeMillis, timeDelay },
};
