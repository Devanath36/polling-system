package votes

import (
	"context"
	"errors"
	"time"

	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

var ErrDuplicateVote = errors.New("participant has already voted on this poll")

type Repository struct {
	col *mongo.Collection
}

func NewRepository(db *mongo.Database) *Repository {
	return &Repository{col: db.Collection("votes")}
}

func (r *Repository) RecordVote(ctx context.Context, vote *models.Vote) error {
	vote.CreatedAt = time.Now().UTC()
	res, err := r.col.InsertOne(ctx, vote)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return ErrDuplicateVote
		}
		return err
	}
	vote.ID = res.InsertedID.(primitive.ObjectID)
	return nil
}

func (r *Repository) HasVoted(ctx context.Context, pollID primitive.ObjectID, participantID string) (bool, string, error) {
	var existing models.Vote
	err := r.col.FindOne(ctx, bson.M{
		"poll_id":        pollID,
		"participant_id": participantID,
	}).Decode(&existing)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return false, "", nil
	}
	if err != nil {
		return false, "", err
	}
	return true, existing.OptionID, nil
}

func (r *Repository) DeleteVote(ctx context.Context, voteID primitive.ObjectID) error {
	_, err := r.col.DeleteOne(ctx, bson.M{"_id": voteID})
	return err
}
