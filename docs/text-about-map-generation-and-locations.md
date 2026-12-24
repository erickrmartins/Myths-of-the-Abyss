Text 1

Important Note
In the game, all decisions you make are based on a myriad of factors. So many in-fact that it is almost impossible to quantify.
Just remember nothing is set in stone and there are no cure-alls. Almost any situation you will find yourself in will be unique and will require you consult may factor other than just the map.

In order to finish the game  you are expected to traverse the Map 3 Consecutive times In Acts I, II & III. For all of the 3 Acts the Map Generation is identical only the Locations content changes.

Generation is identical to in all ascensions accept for 1 factor: After A1 Elites Location rates go from 8% to 16% and to compensate Monster Locations go from 53% to 45%. I am going to assume we are playing on A20.
Map Layout
The map is composed of:
Map Template: A predetermined set of positions where Rooms can be generated or not. (A Grid)
Rooms: Each individual place you can visit. (Also known as a Nodes).
Paths: Lines connecting Rooms. (A connection between two Nodes).
Floors: Rooms on the same horizontal level. (Nodes on the same X Axis).
Locations: Specifies what can be expected when visited.
Boss Room: Additional Room (or Node) added to the top post generation.






Initially the game generates a 7x15 Irregular Isometric Grid (a Grid formed by triangles). Then it randomly chooses one of the Rooms on the 1st Floor (at the bottom of the Grid). It then connects it with a Path to one of the 3 closest Rooms on the 2nd Floor. It continues this pattern to the next Floor Floor.









It repeats this procces 6 time obeying the following rules 2:
The First 2 Rooms randomly chosen at the 1rst Floor cannot be the same. Ensuring that there are always at least 2 different starting locations.

Paths Cannot cross over each other.

Each colour represents a generation of Rooms and Paths.













Afterwards the remaining unpaired (Pathless) Rooms are removed and it will start assigning each room with a Map Location.
Assigning Map Locations
For starters the game will fill in:
all the Rooms on the 1st Floor with Monsters.
Then all the Rooms on the 9th Floor with Treasure.
And all the Rooms on the 15th Floor with Rest Sites.
Then it will take every remaining unassigned Room and randomly determine a Location based on the following odds:



During the assigning proces the following rules override the determined outcome:
Elite and Rest Sites can’t be assigned below the 6th Floor.

Elite, Merchant and Rest Site cannot be consecutive. (eg. you cant have 2 Rest Sites connected with a Path)

A Room that that has 2 or more Paths going out must have all destinations be unique. 2 destinations originating form the same Room cannot share the same Location.

Rest Site cannot be on the 14th Floor.


If on of the rules is broken it will reassign a Location based on the previously mentioned odds until it obeys by all the above rules.

Allocating Boss Room









At the end it simply randomly selects 1 of the 3 a bosses for that Act and connects all of the Rooms on the 15th Floor (Rest Sites) to it.
Game Play Applications
Although interesting there is very little practical application for this knowledge, but hey, now you know.

Elites start spawning at the 6th Floor. You can try to defeat one with Meow’s Lament if Pathing allows.
Apart you will always have 5 Floors free of Elites. However the lack of Rest Sites and the lack of Gold forces you to add cards to your deck at the very beginning of the game since there is very little way of improving your Hero thru other methods.

Of note I find point 3. under Rules Override. Knowing this increases the value of crossroads. Not just for planing for multiple options but also in adding value to the seed you are playing. The more splinting occurs the more varied your Map Locations will be.
On the first 5 Floors for example a 3 way split will always have 1 Monster, 1 Event & 1 Merchant Simply because the other options are unavailable on those Floors and the destined Locations must be different. Passed the 6th Floor Spiting will increase the odds for generating Elites and Rest Sites.

Based solely on Assigning %, and assuming that Event Location involves Combat about 50% of the time, you will be in combat about 75% of the time.
Is that a lot? I don’t know. you wont see combat ¼ of every Room you visit. It would mean that out of 15 Rooms, 11 would be combat related and 4 not.
This is without putting the Pathing into consideration that number could be drastically higher or lower depending on the Paths you choose.

Since combat is usually your main source if Gold income id like to make some calculations for the Cash to Shop Ratio i just made up.
Monsters = 10 to 20 Gold (Av. 15)
Elites = 25 to 35 Gold (Av. 30)
Boss = 95 to 105 Gold. (Av. 100)
From the 75% combat encounter 75% of the time will be Monsters (that’s 75% of 75 or 8 out of 11 Rooms) and the remaining 25% (3 out of 11 Rooms) will be Elites giving you an average of 210 Gold (120 Gold from Monsters and 90 Gold from Elites), not including Boss Reward (+100 Average). Meaning that on average you can expect each floor to be worth, or give you, 14 Gold.
Don’t know what you want to do with that information but next time you see a shop 4 Rooms away you should arrive there with a hypothetical increase of + 56 Gold.
I might be wrong but who’s gonna prove me wrong ¯\_(ツ)_/¯ .


Text 2

I have reverse-engineered map generation algorithm from Slay the Spire and this is how it works
Dev Response!
Algorithm generates 7x15 grid which represents map where every node is empty room. After that it chooses one room from first floor at random and another one from 3 nearest rooms on next floor in order to connect them. It repeats this process with chosen room from second floor and so on until it reaches 15th floor and again repeats this path-creating process exactly 6 times (crossed edges are not allowed and first 2 chosen rooms at first floor can't be the same to ensure at least 2 entering points are exist at any given time). Algo trims edges between first and second floors which connected to common node on second floor denying paths convergence.

Now to the room types distribution. Algorithm counts rooms with connections and after that calculates how many rooms of each type should be there based on following percentages and puting them to "room-types bucket".

ShopRoom=0.05

RestRoom=0.12

EventRoom=0.22

MonsterRoomElite=0.08 (0.08*1.6 in case of ascension level >= 1 )

Fills first floor with regular monsters, 9th with treasures and 15th with rest rooms without using types from the bucket. Now it calculates how many rooms with connections are not assigned with type and adds MonsterRoom to "room-types bucket" until item count in that bucket will be equal to amount of typeless rooms. Shuffles the bucket. After that it goes through every room that has connections and doesn't have type yet and picks first type from the bucket and checks picked room and type for compatibility with following rules:

Rooms on previous floor which are connected with picked one shouldn't be the same type in case if this type is one of MonsterRoomElite, ShopRoom or RestRoom (and TreasureRoom, but there are none of these in bucket anyway).

Sibling-rooms that are connected to the same parent-room can't be the same type.

MonsterRoomElite and RestRoom can't be assigned to rooms below 6th floor.

RestRoom can't be on 14th floor.

If one of rules is broken then algo picks next type from the bucket and can repeat this process until conditions are met. If it reaches bottom of the bucket without reasult then it leaves current room empty and picks next one. In case of conditions are met type will be assigned to room and one instance of room-type will be removed from bucket. When last room is assigned with type(or not) algo fills every connected typeless(empty) room with regular monsters regardless of the rules. That's all with explanation how map generation works. Now about how it doesn't.

Somewhere in MapGenerator class exists function called getCommonAncestor and in this function there is a line of code that must tell which one of 2 nodes located to the left and which one to the right by compering x coordinates of these nodes. But it clearly has a bug since someone mistyped y instead of x:

r/slaythespire - Feature
Feature
I'm assuming it was there for quite a while and seems it has no negative impact on quality of maps so by now it desereves to be called a feature. I think it's a proof that game concept is awesome and no amount of bugs can hurt it.

Also I have made small program which generates layout of 3 acts with given seed in exact same way that the game does so you can have a closer look on what algorithm does.

https://github.com/Ru5ty0ne/sts_map_oracle

Hopefully, devs will not send me cease and desist letter for it since code is mostly ripped off from the game's codebase.


Text 3

Map locations
There are 7 types of map locations in Slay the Spire:

Icon/Name	Description	Info
Unknown Location
Unknown1
Unknown Room
Often contains an event, but may also contain a non-Elite enemy encounter, Treasure Room, or Shop.
The likelihoods of these options are changed by JuzuBracelet Juzu Bracelet and TinyChest Tiny Chest.

Shop
Shop1
Shop
Buy cards, relics, potions, and/or remove a card from your deck, at the cost of some Gold.
Treasure Room
Chest1
Chest
1 random Relic and potentially Gold.
Affected by NlothsMask N'loth's Hungry Face, CursedKey Cursed Key, and Matryoshka Matryoshka.

Rest Site
Rest1
Rest
Rest (heal HP) or Smith (upgrade a card).
Shovel Shovel, Girya Girya, and PeacePipe Peace Pipe add additional options.

Enemy1
Enemy
Basic monster fights (non-Elites).
Elite1
Elite
Fight an Elite monster, gaining a relic as a reward in addition to normal bonuses.
(With the BlackStar Black Star you gain 2 relics.)

An animated flame behind the Elite represents a buffed Elite that holds the Emerald Key for Act 4. (This only shows up once you have completed Act 3 with all characters.)

Boss
Boss Fight	The end of each map leads to a boss. The reward is a choice of 1 of 3 Rare Cards and a choice of 1 of 3 Boss Relics.