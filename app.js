const express = require('express')
const path = require('path')

const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json()) // Essential middleware to parse JSON request bodies

const dbPath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null

// Initialize Database Connection and start server
const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

// Helper functions to map DB field formats to camelCase
const convertPlayerDbObjectToResponseObject = dbObject => {
  return {
    playerId: dbObject.player_id,
    playerName: dbObject.player_name,
  }
}

const convertMatchDbObjectToResponseObject = dbObject => {
  return {
    matchId: dbObject.match_id,
    match: dbObject.match,
    year: dbObject.year,
  }
}

// API 1: GET - Returns a list of all players
app.get('/players/', async (request, response) => {
  const getPlayersQuery = `
    SELECT
      *
    FROM
      player_details;`
  const playersArray = await db.all(getPlayersQuery)
  response.send(
    playersArray.map(eachPlayer =>
      convertPlayerDbObjectToResponseObject(eachPlayer),
    ),
  )
})

// API 2: GET - Returns a specific player based on ID
app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `
    SELECT
      *
    FROM
      player_details
    WHERE
      player_id = ${playerId};`
  const player = await db.get(getPlayerQuery)
  response.send(convertPlayerDbObjectToResponseObject(player))
})

// API 3: PUT - Updates the name of a specific player based on ID
app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const {playerName} = request.body
  const updatePlayerQuery = `
    UPDATE
      player_details
    SET
      player_name = '${playerName}'
    WHERE
      player_id = ${playerId};`
  await db.run(updatePlayerQuery)
  response.send('Player Details Updated')
})

// API 4: GET - Returns the match details of a specific match
app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const getMatchQuery = `
    SELECT
      *
    FROM
      match_details
    WHERE
      match_id = ${matchId};`
  const matchDetails = await db.get(getMatchQuery)
  response.send(convertMatchDbObjectToResponseObject(matchDetails))
})

// API 5: GET - Returns a list of all the matches of a player
app.get('/players/:playerId/matches/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerMatchesQuery = `
    SELECT
      match_details.match_id,
      match_details.match,
      match_details.year
    FROM
      player_match_score
    INNER JOIN
      match_details ON player_match_score.match_id = match_details.match_id
    WHERE
      player_match_score.player_id = ${playerId};`
  const matchesArray = await db.all(getPlayerMatchesQuery)
  response.send(
    matchesArray.map(eachMatch =>
      convertMatchDbObjectToResponseObject(eachMatch),
    ),
  )
})

// API 6: GET - Returns a list of players of a specific match
app.get('/matches/:matchId/players/', async (request, response) => {
  const {matchId} = request.params
  const getMatchPlayersQuery = `
    SELECT
      player_details.player_id,
      player_details.player_name
    FROM
      player_match_score
    INNER JOIN
      player_details ON player_match_score.player_id = player_details.player_id
    WHERE
      player_match_score.match_id = ${matchId};`
  const playersArray = await db.all(getMatchPlayersQuery)
  response.send(
    playersArray.map(eachPlayer =>
      convertPlayerDbObjectToResponseObject(eachPlayer),
    ),
  )
})

// API 7: GET - Returns total score statistics of a player based on ID
app.get('/players/:playerId/playerScores/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerStatsQuery = `
    SELECT
      player_details.player_id AS playerId,
      player_details.player_name AS playerName,
      SUM(player_match_score.score) AS totalScore,
      SUM(player_match_score.fours) AS totalFours,
      SUM(player_match_score.sixes) AS totalSixes
    FROM
      player_match_score
    INNER JOIN
      player_details ON player_match_score.player_id = player_details.player_id
    WHERE
      player_match_score.player_id = ${playerId};`
  const playerStats = await db.get(getPlayerStatsQuery)
  response.send(playerStats)
})

// Exporting the express instance using CommonJS default export syntax
module.exports = app
