package polls

import (
	"context"
	"errors"
	"time"

	"github.com/quorum/live-polling-system/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var ErrPollNotFound = errors.New("poll not found")

type Repository struct {
	pollsCol *mongo.Collection
	votesCol *mongo.Collection
}

func NewRepository(db *mongo.Database) *Repository {
	return &Repository{
		pollsCol: db.Collection("polls"),
		votesCol: db.Collection("votes"),
	}
}

func (r *Repository) Create(ctx context.Context, poll *models.Poll) error {
	now := time.Now().UTC()
	poll.CreatedAt = now
	poll.UpdatedAt = now
	res, err := r.pollsCol.InsertOne(ctx, poll)
	if err != nil {
		return err
	}
	poll.ID = res.InsertedID.(primitive.ObjectID)
	return nil
}

func (r *Repository) FindByOwner(ctx context.Context, ownerID primitive.ObjectID) ([]models.Poll, error) {
	opts := options.Find().SetSort(bson.D{{Key: "created_at", Value: -1}})
	cursor, err := r.pollsCol.Find(ctx, bson.M{"owner_id": ownerID}, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var list []models.Poll
	if err := cursor.All(ctx, &list); err != nil {
		return nil, err
	}
	if list == nil {
		list = []models.Poll{}
	}
	return list, nil
}

func (r *Repository) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Poll, error) {
	var poll models.Poll
	err := r.pollsCol.FindOne(ctx, bson.M{"_id": id}).Decode(&poll)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, ErrPollNotFound
	}
	return &poll, err
}

func (r *Repository) FindBySlug(ctx context.Context, slug string) (*models.Poll, error) {
	var poll models.Poll
	err := r.pollsCol.FindOne(ctx, bson.M{"slug": slug}).Decode(&poll)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, ErrPollNotFound
	}
	return &poll, err
}

func (r *Repository) Update(ctx context.Context, id primitive.ObjectID, question string, optSlice []models.PollOption, status models.PollStatus, totalVotes int64) (*models.Poll, error) {
	update := bson.M{
		"$set": bson.M{
			"question":    question,
			"options":     optSlice,
			"status":      status,
			"total_votes": totalVotes,
			"updated_at":  time.Now().UTC(),
		},
	}
	opts := options.FindOneAndUpdate().SetReturnDocument(options.After)
	var updated models.Poll
	err := r.pollsCol.FindOneAndUpdate(ctx, bson.M{"_id": id}, update, opts).Decode(&updated)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, ErrPollNotFound
	}
	return &updated, err
}

func (r *Repository) UpdateStatus(ctx context.Context, id primitive.ObjectID, status models.PollStatus) (*models.Poll, error) {
	update := bson.M{
		"$set": bson.M{
			"status":     status,
			"updated_at": time.Now().UTC(),
		},
	}
	opts := options.FindOneAndUpdate().SetReturnDocument(options.After)
	var updated models.Poll
	err := r.pollsCol.FindOneAndUpdate(ctx, bson.M{"_id": id}, update, opts).Decode(&updated)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, ErrPollNotFound
	}
	return &updated, err
}

func (r *Repository) IncrementOptionVote(ctx context.Context, pollID primitive.ObjectID, optionID string) (*models.Poll, error) {
	filter := bson.M{
		"_id":        pollID,
		"status":     models.PollStatusActive,
		"options.id": optionID,
	}
	update := bson.M{
		"$inc": bson.M{
			"options.$.vote_count": 1,
			"total_votes":          1,
		},
		"$set": bson.M{
			"updated_at": time.Now().UTC(),
		},
	}
	opts := options.FindOneAndUpdate().SetReturnDocument(options.After)
	var updated models.Poll
	err := r.pollsCol.FindOneAndUpdate(ctx, filter, update, opts).Decode(&updated)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, ErrPollNotFound
	}
	return &updated, err
}

func (r *Repository) Delete(ctx context.Context, id primitive.ObjectID) error {
	res, err := r.pollsCol.DeleteOne(ctx, bson.M{"_id": id})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return ErrPollNotFound
	}
	_, _ = r.votesCol.DeleteMany(ctx, bson.M{"poll_id": id})
	return nil
}

func (r *Repository) FindActive(ctx context.Context) ([]models.Poll, error) {
	cursor, err := r.pollsCol.Find(ctx, bson.M{"status": models.PollStatusActive})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var list []models.Poll
	if err := cursor.All(ctx, &list); err != nil {
		return nil, err
	}
	return list, nil
}
