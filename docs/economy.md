---
article_published: 2020-12-18 # 904c050
document_title: Survival economy, market and trading commands
description: Sell items on the Left4Craft market with /mt. Check your balance with /bal or use /trade to exchange items, money, XP or claim blocks with another player.
---
# Economy

Money can be earned by [voting](https://www.left4craft.org/vote), trading with players, participating in [count to a million](https://discord.com/channels/424571587413540874/779454172826697728) in the Discord server or selling items to the market.

Trade can take place either on the [public marketplace](#market) or privately through [`/trade`](#trade).

## Earnings per action
| Action                     | Earnings |
| -------------------------- | -------- |
| Voting                     | $100     |
| Selling Item               | Varies   |
| Discord count to a million | $25      |

## Commands
| Command                  | Aliases   | Description                      |
| ------------------------ | --------- | -------------------------------- |
| `/balance [player]`      | `/bal`    | See how much money you have      |
| `/balancetop`            | `/baltop` | See who has the most money       |
| `/pay <player> <amount>` |           | Transfer money to another player |
| `/trade <player>`        |           | Trade with a player              |
| `/mt`                    |           | Opens the main GUI.              |

### Market

The virtual marketplace allows players to list items for sale at a set price which other players can buy, even when the seller is offline.
You can also buy and sell items to the server to earn money. Most transactions are taxed.

#### Commands

| Command                                                    | Description                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------ |
| `/mt`                                                      | Opens the main GUI.                                          |
| `/mt help`                                                 | Lists all commands and their description.                    |
| `/mt sell`                                                 | Sell the item in your hand.                                  |
| `/mt sell all`                                             | Sells all items of the same type in your hand.               |
| `/mt price`                                                | Check the price of the item in your hand.                    |
| `/mt shop`                                                 | Opens the buy page.                                          |
| `/mt market`                                               | Opens the market page where you may buy from other players.  |
| `/mt market sell <price>`                                  | List items on the market for other players to buy.           |

### Trade

The Trade GUI allows two players to safely exchange items, money, XP (experience points), and claim blocks. Neither player can take the other's items until both accept the trade.

Initiate trade with  `/trade <player>`. The other player will have 15 seconds to accept your trade offer by clicking in chat.
