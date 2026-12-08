const {
  validateConcernPayload,
  validateConcernQuery,
} = require('../validators/concernValidator');

const {
  createReportSubmission,
  getConcerns,
  getConcernDetail,
  getConcernAttachment,
  getAdminResponseAttachment,
  removeUploadedFiles,
} = require('../services/concernService');
const { uploadDirectory } = require('../middleware/concernUpload');
const path = require('path');
const { validateConcernId } = require('../validators/adminConcernValidator');

async function showConcern(request, response) {
  const id = validateConcernId(request.params);
  if (!id.valid) return response.status(400).json({ error: id.error });
  try {
    const result = await getConcernDetail(id.value.concernId, Number(request.user.id));
    if (!result) return response.status(404).json({ error: 'Concern not found' });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Concern retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve concern' });
  }
}

async function listConcerns(request, response) {
  const validation = validateConcernQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getConcerns(validation.value, Number(request.user.id));
    return response.status(200).json(result);
  } catch (error) {
    console.error('Concern listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve concerns' });
  }
}

async function createReport(request, response) {
  const validation = validateConcernPayload(request.body);
  if (!validation.valid) {
    await removeUploadedFiles(request.files);
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await createReportSubmission({
      ...validation.value,
      userId: Number(request.user.id),
      files: request.files || [],
    });
    return response.status(201).json({ report: result.concern, attachments: result.attachments });
  } catch (error) {
    console.error('Report submission failed:', error);
    return response.status(500).json({ error: 'Unable to submit report' });
  }
}

async function sendAttachment(request, response, recordTypes) {
  const concern = validateConcernId(request.params);
  const attachmentId = Number(request.params.attachmentId);
  if (!concern.valid || !/^\d+$/.test(request.params.attachmentId || '')
    || !Number.isSafeInteger(attachmentId) || attachmentId <= 0) {
    return response.status(400).json({ error: 'Invalid concern or attachment id' });
  }

  try {
    const attachment = await getConcernAttachment(concern.value.concernId, attachmentId, recordTypes);
    if (!attachment) return response.status(404).json({ error: 'Attachment not found' });

    const filePath = path.join(uploadDirectory, path.basename(attachment.stored_name));
    response.set('Content-Type', attachment.mime_type);
    return response.download(filePath, attachment.original_name, (error) => {
      if (!error) return;
      if (response.headersSent) return response.destroy(error);
      return response.status(error.code === 'ENOENT' ? 404 : 500).json({
        error: error.code === 'ENOENT' ? 'Attachment file not found' : 'Unable to retrieve attachment',
      });
    });
  } catch (error) {
    console.error('Attachment retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve attachment' });
  }
}

async function downloadAdminResponseAttachment(request, response) {
  const concern = validateConcernId(request.params);
  const responseId = Number(request.params.responseId);
  const attachmentId = Number(request.params.attachmentId);
  if (!concern.valid
    || !/^\d+$/.test(request.params.responseId || '')
    || !Number.isSafeInteger(responseId)
    || responseId <= 0
    || !/^\d+$/.test(request.params.attachmentId || '')
    || !Number.isSafeInteger(attachmentId)
    || attachmentId <= 0) {
    return response.status(400).json({ error: 'Invalid concern, response, or attachment id' });
  }

  try {
    const attachment = await getAdminResponseAttachment(
      concern.value.concernId,
      responseId,
      attachmentId,
    );
    if (!attachment) return response.status(404).json({ error: 'Attachment not found' });

    const filePath = path.join(uploadDirectory, path.basename(attachment.stored_name));
    response.set('Content-Type', attachment.mime_type);
    return response.download(filePath, attachment.original_name, (error) => {
      if (!error) return;
      if (response.headersSent) return response.destroy(error);
      return response.status(error.code === 'ENOENT' ? 404 : 500).json({
        error: error.code === 'ENOENT' ? 'Attachment file not found' : 'Unable to retrieve attachment',
      });
    });
  } catch (error) {
    console.error('Admin response attachment retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve attachment' });
  }
}

function downloadAttachment(request, response) {
  return sendAttachment(request, response, ['concern']);
}

function downloadAdminAttachment(request, response) {
  return sendAttachment(request, response, ['report', 'concern']);
}

module.exports = {
  createReport,
  downloadAdminAttachment,
  downloadAdminResponseAttachment,
  downloadAttachment,
  listConcerns,
  showConcern,
};
