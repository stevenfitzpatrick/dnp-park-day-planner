# 5. Do not ask for adults' heights

**Decision.** The planner asks for and checks children's heights only. It takes every adult to be tall
enough for every ride. Adult heights saved by earlier versions are dropped when the trip is opened.

This is a deliberate exception to "unknown is not zero". The highest limit we list is
140 cm, below almost every adult, so the question cost every family time and helped very few.

**Cost.** An adult shorter than a ride's limit can be shown that ride. The ride's own height check
still applies.
