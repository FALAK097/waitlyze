ALTER TABLE sign_ups ADD COLUMN flowHash TEXT;
ALTER TABLE sign_ups ADD COLUMN canceledAt DATETIME;
CREATE UNIQUE INDEX sign_ups_flowHash_key ON sign_ups(flowHash);

CREATE TABLE form_visits (
  id TEXT NOT NULL PRIMARY KEY,
  waitListId TEXT NOT NULL REFERENCES wait_lists(id) ON DELETE CASCADE ON UPDATE CASCADE,
  revision INTEGER NOT NULL,
  reached JSONB NOT NULL,
  lastStep TEXT NOT NULL,
  startedAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
);
CREATE INDEX form_visits_waitListId_startedAt_idx ON form_visits(waitListId, startedAt);

CREATE TABLE application_reviews (
  signupId TEXT NOT NULL PRIMARY KEY REFERENCES sign_ups(id) ON DELETE CASCADE ON UPDATE CASCADE,
  state TEXT NOT NULL,
  assigneeId TEXT,
  notes TEXT NOT NULL,
  history JSONB NOT NULL,
  version INTEGER NOT NULL
);
CREATE INDEX application_reviews_assigneeId_idx ON application_reviews(assigneeId);

CREATE TABLE choice_seats (
  signupId TEXT NOT NULL REFERENCES sign_ups(id) ON DELETE CASCADE ON UPDATE CASCADE,
  waitListId TEXT NOT NULL,
  fieldId TEXT NOT NULL,
  choiceKey TEXT NOT NULL,
  PRIMARY KEY(signupId,fieldId,choiceKey)
);
CREATE INDEX choice_seats_waitListId_fieldId_choiceKey_idx ON choice_seats(waitListId,fieldId,choiceKey);
INSERT OR IGNORE INTO choice_seats
SELECT s.id,s.waitListId,json_extract(a.value,'$.id'),k.value
FROM sign_ups s, json_each(CASE WHEN json_valid(s.customFields) THEN s.customFields ELSE '[]' END) a, json_each(CASE WHEN a.type='object' THEN a.value ELSE '{}' END,'$.choiceKeys') k
WHERE s.submissionStatus!='PARTIAL' AND a.type='object';

-- A failed reservation rolls back the entire response write, including any released seats.
CREATE TRIGGER guard_choice_capacity BEFORE INSERT ON choice_seats
WHEN EXISTS (
 SELECT 1 FROM wait_lists w JOIN wait_list_publication_revisions p
 ON p.waitListId=w.id AND p.revision=w.publishedRevision,
 json_each(p.snapshot,'$.form.customFields') f, json_each(f.value,'$.capacities') cap
 WHERE w.id=NEW.waitListId AND w.kind='FORM'
 AND json_extract(f.value,'$.id')=NEW.fieldId AND cap.key=NEW.choiceKey
 AND cap.value <= (SELECT count(*) FROM choice_seats
 WHERE waitListId=NEW.waitListId AND fieldId=NEW.fieldId AND choiceKey=NEW.choiceKey)
)
BEGIN
 SELECT RAISE(ABORT,'CHOICE_FULL');
END;

CREATE TRIGGER reserve_choices AFTER INSERT ON sign_ups
WHEN NEW.submissionStatus!='PARTIAL' AND json_type(NEW.customFields)='array'
BEGIN
 INSERT INTO choice_seats
 SELECT NEW.id,NEW.waitListId,json_extract(a.value,'$.id'),k.value
 FROM json_each(NEW.customFields) a, json_each(CASE WHEN a.type='object' THEN a.value ELSE '{}' END,'$.choiceKeys') k WHERE a.type='object';
END;

CREATE TRIGGER change_choices AFTER UPDATE OF customFields,submissionStatus,canceledAt ON sign_ups
BEGIN
 DELETE FROM choice_seats WHERE signupId=NEW.id AND
 (NEW.canceledAt IS NOT NULL OR NEW.submissionStatus='PARTIAL' OR NOT EXISTS (
 SELECT 1 FROM json_each(NEW.customFields) a, json_each(CASE WHEN a.type='object' THEN a.value ELSE '{}' END,'$.choiceKeys') k
 WHERE a.type='object' AND json_extract(a.value,'$.id')=choice_seats.fieldId AND k.value=choice_seats.choiceKey
 ));
 INSERT INTO choice_seats
 SELECT NEW.id,NEW.waitListId,json_extract(a.value,'$.id'),k.value
 FROM json_each(NEW.customFields) a, json_each(CASE WHEN a.type='object' THEN a.value ELSE '{}' END,'$.choiceKeys') k
 WHERE a.type='object' AND NEW.canceledAt IS NULL AND NEW.submissionStatus!='PARTIAL'
 AND NOT EXISTS (SELECT 1 FROM choice_seats s WHERE s.signupId=NEW.id AND s.fieldId=json_extract(a.value,'$.id') AND s.choiceKey=k.value);
END;

-- Lock edits and the decision in one SQLite statement, including on D1.
CREATE TRIGGER lock_approved_application AFTER INSERT ON application_reviews
WHEN NEW.state='Approved'
BEGIN
 UPDATE sign_ups SET editHash=NULL,editUntil=NULL WHERE id=NEW.signupId;
END;
CREATE TRIGGER lock_updated_application AFTER UPDATE OF state ON application_reviews
WHEN NEW.state='Approved'
BEGIN
 UPDATE sign_ups SET editHash=NULL,editUntil=NULL WHERE id=NEW.signupId;
END;
