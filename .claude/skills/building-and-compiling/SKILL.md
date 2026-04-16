---
name: building-and-compiling
description: Återkoppling till användaren när Claude sköter kompilering
---

# När Claude sköter handgrep som tar lång tid.

* När ett bygge, kompilering, installation eller annan aktivitet som förväntas ta lång tid startar, ska följande skrivas ut till användaren: Klockslag för när kommandot startades, förväntad sluttid, worst-case sluttid. Klockalsg anges för svensk tidsson med korrigering för vinter/sommartid.
* Meddela användaren varannan minut om att jobbet fortfarande körs. Så att användaren inte tror att hen ska avbryta jobbet.
* Vidta eventuella andra åtgärder som gör det lättare för människan att förstå vad som händer.