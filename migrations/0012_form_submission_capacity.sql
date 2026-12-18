-- Serialize the last slot against the published rules, including resumed drafts.
CREATE TRIGGER guard_form_insert BEFORE INSERT ON sign_ups
WHEN NEW.submissionStatus!='PARTIAL' AND NEW.canceledAt IS NULL
 AND EXISTS (
   SELECT 1 FROM wait_lists w
   JOIN wait_list_publication_revisions p ON p.waitListId=w.id AND p.revision=w.publishedRevision
   WHERE w.id=NEW.waitListId AND w.kind='FORM'
     AND json_extract(p.snapshot,'$.form.lifecycle.maxSubmissions') > 0
     AND coalesce(json_extract(p.snapshot,'$.form.lifecycle.overflowMode'),'close')='close'
     AND (SELECT count(*) FROM sign_ups WHERE waitListId=w.id
          AND submissionStatus!='PARTIAL' AND canceledAt IS NULL)
          >= json_extract(p.snapshot,'$.form.lifecycle.maxSubmissions')
 )
BEGIN
 SELECT RAISE(ABORT,'FORM_CAP_REACHED');
END;

CREATE TRIGGER guard_form_completion BEFORE UPDATE OF submissionStatus,canceledAt ON sign_ups
WHEN (OLD.submissionStatus='PARTIAL' OR OLD.canceledAt IS NOT NULL)
 AND NEW.submissionStatus!='PARTIAL' AND NEW.canceledAt IS NULL
 AND EXISTS (
   SELECT 1 FROM wait_lists w
   JOIN wait_list_publication_revisions p ON p.waitListId=w.id AND p.revision=w.publishedRevision
   WHERE w.id=NEW.waitListId AND w.kind='FORM'
     AND json_extract(p.snapshot,'$.form.lifecycle.maxSubmissions') > 0
     AND coalesce(json_extract(p.snapshot,'$.form.lifecycle.overflowMode'),'close')='close'
     AND (SELECT count(*) FROM sign_ups WHERE waitListId=w.id
          AND submissionStatus!='PARTIAL' AND canceledAt IS NULL)
          >= json_extract(p.snapshot,'$.form.lifecycle.maxSubmissions')
 )
BEGIN
 SELECT RAISE(ABORT,'FORM_CAP_REACHED');
END;
