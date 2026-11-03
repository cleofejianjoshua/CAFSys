const CLASSROOM_API_URL = 'https://classroom.googleapis.com/v1/courses';
const ALLOWED_EMAIL_PATTERN = /^[^\s@]+@adnu\.edu\.ph$/i;

async function fetchClassroomPage(courseId, accessToken, pageToken) {
  const url = new URL(`${CLASSROOM_API_URL}/${encodeURIComponent(courseId)}/students`);
  url.searchParams.set('pageSize', '100');
  if (pageToken) {
    url.searchParams.set('pageToken', pageToken);
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Google Classroom roster request failed (${response.status}): ${details}`);
  }

  return response.json();
}

async function getClassroomStudentEmails(courseId, accessToken) {
  const emails = new Set();
  let pageToken;

  do {
    const page = await fetchClassroomPage(courseId, accessToken, pageToken);
    for (const student of page.students || []) {
      const email = student.profile?.emailAddress?.trim().toLowerCase();
      if (email && ALLOWED_EMAIL_PATTERN.test(email)) {
        emails.add(email);
      }
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  return [...emails];
}

async function syncAllowedStudentEmails(pool, {
  courseId = process.env.GOOGLE_CLASSROOM_COURSE_ID,
  accessToken = process.env.GOOGLE_CLASSROOM_ACCESS_TOKEN,
} = {}) {
  if (!courseId || !accessToken) {
    throw new Error(
      'GOOGLE_CLASSROOM_COURSE_ID and GOOGLE_CLASSROOM_ACCESS_TOKEN are required to sync the roster',
    );
  }

  const emails = await getClassroomStudentEmails(courseId, accessToken);
  if (emails.length === 0) {
    throw new Error('Google Classroom returned no valid @adnu.edu.ph student email addresses');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE allowed_student_emails
       SET is_active = FALSE, updated_at = NOW()
       WHERE source = 'google_classroom'`,
    );

    for (const email of emails) {
      await client.query(
        `INSERT INTO allowed_student_emails (email, is_active, source, updated_at)
         VALUES ($1, TRUE, 'google_classroom', NOW())
         ON CONFLICT (email)
         DO UPDATE SET is_active = TRUE, source = 'google_classroom', updated_at = NOW()`,
        [email],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return emails;
}

module.exports = {
  getClassroomStudentEmails,
  syncAllowedStudentEmails,
};
