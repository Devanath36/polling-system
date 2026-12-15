package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type PollStatus string

const (
	PollStatusActive PollStatus = "active"
	PollStatusClosed PollStatus = "closed"
)

type PollOption struct {
	ID        string `bson:"id" json:"id"`
	Text      string `bson:"text" json:"text"`
	VoteCount int64  `bson:"vote_count" json:"vote_count"`
}

type Poll struct {
	ID         primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	OwnerID    primitive.ObjectID `bson:"owner_id" json:"owner_id"`
	Slug       string             `bson:"slug" json:"slug"`
	Question   string             `bson:"question" json:"question"`
	Options    []PollOption       `bson:"options" json:"options"`
	Status     PollStatus         `bson:"status" json:"status"`
	TotalVotes int64              `bson:"total_votes" json:"total_votes"`
	CreatedAt  time.Time          `bson:"created_at" json:"created_at"`
	UpdatedAt  time.Time          `bson:"updated_at" json:"updated_at"`
}

type PollResultsPayload struct {
	Event       string         `json:"event,omitempty"`
	PollID      string         `json:"poll_id"`
	Slug        string         `json:"slug"`
	Question    string         `json:"question"`
	Status      PollStatus     `json:"status"`
	TotalVotes  int64          `json:"total_votes"`
	Options     []OptionResult `json:"options"`
	LastUpdated time.Time      `json:"last_updated"`
}

type OptionResult struct {
	ID         string  `json:"id"`
	Text       string  `json:"text"`
	VoteCount  int64   `json:"vote_count"`
	Percentage float64 `json:"percentage"`
}
