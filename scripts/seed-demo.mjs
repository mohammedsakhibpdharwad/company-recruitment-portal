import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding FULL demo data for every SAKHINEX page...');

  const admin = await prisma.user.findUnique({
    where: { email: 'admin@sakhinex.com' },
  });
  if (!admin) {
    throw new Error('admin@sakhinex.com not found. Run node scripts/seed.mjs first.');
  }
  const demoPasswordHash = admin.password;

  // 1. Universities
  const uni1 = await prisma.university.upsert({
    where: { code: 'PRES-BLR' },
    update: {},
    create: {
      name: 'Presidency University',
      code: 'PRES-BLR',
      city: 'Bengaluru',
      state: 'Karnataka',
      website: 'https://presidencyuniversity.in',
      placementEmail: 'placements@presidencyuniversity.in',
      description: 'Leading engineering and management university in Bengaluru.',
      isVerified: true,
    },
  });

  const uni2 = await prisma.university.upsert({
    where: { code: 'RVCE-BLR' },
    update: {},
    create: {
      name: 'RV College of Engineering',
      code: 'RVCE-BLR',
      city: 'Bengaluru',
      state: 'Karnataka',
      website: 'https://rvce.edu.in',
      placementEmail: 'tpo@rvce.edu.in',
      description: 'Premier autonomous technical institution.',
      isVerified: true,
    },
  });

  // 2. Companies (Verified + Unverified for Admin approval view)
  const companyData = [
    {
      name: 'NexaCloud Systems',
      slug: 'nexacloud-systems',
      industry: 'Cloud & SaaS',
      website: 'https://nexacloud.example.com',
      headquarters: 'Bengaluru, India',
      companySize: '1,000 - 5,000',
      description: 'Enterprise cloud infrastructure and AI observability platform.',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date(),
    },
    {
      name: 'FinPulse Technologies',
      slug: 'finpulse-technologies',
      industry: 'FinTech',
      website: 'https://finpulse.example.com',
      headquarters: 'Mumbai, India',
      companySize: '500 - 1,000',
      description: 'Next-generation digital payments and automated treasury software.',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date(),
    },
    {
      name: 'Vertex AI Labs',
      slug: 'vertex-ai-labs',
      industry: 'Artificial Intelligence',
      website: 'https://vertexailabs.example.com',
      headquarters: 'Hyderabad, India',
      companySize: '200 - 500',
      description: 'Applied machine learning research and developer tooling.',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date(),
    },
    {
      name: 'OrbitPay Solutions',
      slug: 'orbitpay-solutions',
      industry: 'Payments',
      website: 'https://orbitpay.example.com',
      headquarters: 'Pune, India',
      companySize: '100 - 200',
      description: 'Cross-border payment gateways for modern startups.',
      verificationStatus: 'UNVERIFIED',
    },
  ];

  const companies = [];
  for (const c of companyData) {
    companies.push(await prisma.company.upsert({ where: { slug: c.slug }, update: {}, create: c }));
  }

  // 3. Coordinator
  const coordUser = await prisma.user.upsert({
    where: { email: 'coordinator@sakhinex.com' },
    update: {},
    create: {
      name: 'Dr. Kavitha Rao',
      email: 'coordinator@sakhinex.com',
      password: demoPasswordHash,
      role: 'COORDINATOR',
      emailVerified: true,
      isActive: true,
      coordinatorProfile: {
        create: {
          universityId: uni1.id,
          designation: 'Head of Placements',
          department: 'Computer Science & Engineering',
          phone: '+91 98450 11223',
          approvalStatus: 'APPROVED',
          approvedAt: new Date(),
        },
      },
    },
  });

  // 4. Recruiters (Approved + Pending for Admin view)
  const rec1User = await prisma.user.upsert({
    where: { email: 'recruiter@nexacloud.com' },
    update: {},
    create: {
      name: 'Rohan Mehta',
      email: 'recruiter@nexacloud.com',
      password: demoPasswordHash,
      role: 'RECRUITER',
      emailVerified: true,
      isActive: true,
      recruiterProfile: {
        create: {
          companyId: companies[0].id,
          designation: 'Senior Technical Recruiter',
          phone: '+91 98800 33445',
          approvalStatus: 'APPROVED',
          approvedAt: new Date(),
        },
      },
    },
    include: { recruiterProfile: true },
  });

  const rec2User = await prisma.user.upsert({
    where: { email: 'hr@finpulse.com' },
    update: {},
    create: {
      name: 'Ananya Sharma',
      email: 'hr@finpulse.com',
      password: demoPasswordHash,
      role: 'RECRUITER',
      emailVerified: true,
      isActive: true,
      recruiterProfile: {
        create: {
          companyId: companies[1].id,
          designation: 'Campus Hiring Lead',
          phone: '+91 98200 55667',
          approvalStatus: 'APPROVED',
          approvedAt: new Date(),
        },
      },
    },
    include: { recruiterProfile: true },
  });

  await prisma.user.upsert({
    where: { email: 'hiring@orbitpay.com' },
    update: {},
    create: {
      name: 'Vikram Joshi',
      email: 'hiring@orbitpay.com',
      password: demoPasswordHash,
      role: 'RECRUITER',
      emailVerified: true,
      isActive: true,
      recruiterProfile: {
        create: {
          companyId: companies[3].id,
          designation: 'Talent Acquisition Specialist',
          approvalStatus: 'PENDING',
        },
      },
    },
  });

  // 5. Students
  const studentsInput = [
    { name: 'Aarav Patel', email: 'student@sakhinex.com', branch: 'CSE', cgpa: 8.7, uni: uni1, skills: 'TypeScript, React, Next.js, Node.js, PostgreSQL' },
    { name: 'Priya Nair', email: 'priya.nair@sakhinex.com', branch: 'ISE', cgpa: 9.1, uni: uni1, skills: 'Python, Machine Learning, FastAPI, Docker, SQL' },
    { name: 'Karan Verma', email: 'karan.verma@sakhinex.com', branch: 'ECE', cgpa: 7.9, uni: uni2, skills: 'C++, Java, Spring Boot, AWS, Redis' },
    { name: 'Sneha Kulkarni', email: 'sneha.k@sakhinex.com', branch: 'CSE', cgpa: 8.4, uni: uni1, skills: 'React, Tailwind CSS, GraphQL, Git, Prisma' },
  ];

  const students = [];
  for (const s of studentsInput) {
    students.push(
      await prisma.user.upsert({
        where: { email: s.email },
        update: {},
        create: {
          name: s.name,
          email: s.email,
          password: demoPasswordHash,
          role: 'STUDENT',
          emailVerified: true,
          isActive: true,
          studentProfile: {
            create: {
              universityId: s.uni.id,
              universityName: s.uni.name,
              degree: 'B.Tech',
              branch: s.branch,
              graduationYear: 2027,
              cgpa: s.cgpa,
              backlogs: 0,
              headline: `Final Year ${s.branch} Student | Full-Stack Developer`,
              bio: 'Passionate about building scalable web applications and cloud-native software.',
              skills: s.skills,
              technicalInterests: 'Cloud Computing, Distributed Systems, AI',
              linkedinUrl: 'https://linkedin.com',
              githubUrl: 'https://github.com',
            },
          },
        },
        include: { studentProfile: true },
      })
    );
  }

  // 6. Demo Resume for Student Dashboard
  const resume = await prisma.resume.upsert({
    where: { storageKey: 'demo/aarav-patel-resume-2027.pdf' },
    update: {},
    create: {
      studentId: students[0].studentProfile.id,
      title: 'Aarav Patel - SDE Resume 2027',
      fileName: 'Aarav_Patel_SDE_2027.pdf',
      mimeType: 'application/pdf',
      fileSize: 245760,
      storageProvider: 'LOCAL_PRIVATE',
      storageKey: 'demo/aarav-patel-resume-2027.pdf',
      checksum: 'demo-checksum-123456',
      isDefault: true,
    },
  });

  // 7. Hiring Drive
  const drive = await prisma.hiringDrive.create({
    data: {
      title: 'Winter Campus Placement Drive 2027',
      description: 'Annual on-campus and hybrid recruitment drive for final-year engineering students.',
      companyId: companies[0].id,
      recruiterId: rec1User.recruiterProfile.id,
      universityId: uni1.id,
      driveDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      location: 'Bengaluru Campus / Hybrid',
      isApproved: true,
      status: 'OPEN',
    },
  });

  // 8. Job Postings (Full-Time + Internships)
  const job1 = await prisma.jobPosting.create({
    data: {
      recruiterId: rec1User.recruiterProfile.id,
      companyId: companies[0].id,
      hiringDriveId: drive.id,
      title: 'Software Development Engineer (SDE-1)',
      role: 'Full Stack Engineer',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      description: 'Build high-throughput cloud dashboards and microservices using TypeScript, Next.js, and SQL.',
      responsibilities: 'Design REST APIs, write automated Vitest tests, collaborate with product and SRE teams.',
      requiredSkills: 'TypeScript, React, Next.js, Node.js, SQL',
      location: 'Bengaluru, Karnataka',
      salaryPackage: '14 - 18 LPA',
      minCgpa: 7.0,
      maxBacklogs: 0,
      eligibleBranches: 'CSE, ISE, ECE',
      eligibleBatch: 2027,
      openingsCount: 6,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isFeatured: true,
      status: 'OPEN',
    },
  });

  const job2 = await prisma.jobPosting.create({
    data: {
      recruiterId: rec2User.recruiterProfile.id,
      companyId: companies[1].id,
      title: 'Backend Engineer Intern',
      role: 'Backend Developer',
      employmentType: 'INTERNSHIP',
      workMode: 'REMOTE',
      description: 'Work on real-time payment reconciliation APIs and distributed queuing systems.',
      responsibilities: 'Optimize SQL queries, implement JWT auth flows, build webhook integrations.',
      requiredSkills: 'Node.js, Python, SQL, Redis, Docker',
      location: 'Mumbai / Remote',
      salaryPackage: '10 - 12 LPA (PPO)',
      stipend: '₹40,000 / month',
      minCgpa: 6.5,
      maxBacklogs: 1,
      eligibleBranches: 'CSE, ISE, ECE, EEE',
      eligibleBatch: 2027,
      openingsCount: 4,
      deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      isFeatured: true,
      status: 'OPEN',
    },
  });

  const job3 = await prisma.jobPosting.create({
    data: {
      recruiterId: rec1User.recruiterProfile.id,
      companyId: companies[2].id,
      title: 'Machine Learning Engineer',
      role: 'AI / ML Engineer',
      employmentType: 'FULL_TIME',
      workMode: 'ONSITE',
      description: 'Develop evaluation pipelines and deploy production LLM and computer vision services.',
      responsibilities: 'Fine-tune models, benchmark latency, maintain MLOps pipelines.',
      requiredSkills: 'Python, PyTorch, FastAPI, Docker, SQL',
      location: 'Hyderabad, Telangana',
      salaryPackage: '16 - 22 LPA',
      minCgpa: 8.0,
      maxBacklogs: 0,
      eligibleBranches: 'CSE, ISE, AI/ML',
      eligibleBatch: 2027,
      openingsCount: 3,
      deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      isFeatured: false,
      status: 'OPEN',
    },
  });

  const job4 = await prisma.jobPosting.create({
    data: {
      recruiterId: rec2User.recruiterProfile.id,
      companyId: companies[0].id,
      title: 'Frontend Engineering Intern',
      role: 'React / Next.js Developer',
      employmentType: 'INTERNSHIP',
      workMode: 'HYBRID',
      description: 'Build responsive design systems and interactive analytics dashboards with Tailwind CSS.',
      requiredSkills: 'React, Next.js, TypeScript, Tailwind CSS',
      location: 'Bengaluru, Karnataka',
      salaryPackage: '12 LPA (PPO)',
      stipend: '₹35,000 / month',
      minCgpa: 6.5,
      maxBacklogs: 0,
      eligibleBranches: 'CSE, ISE, ECE',
      eligibleBatch: 2027,
      openingsCount: 5,
      deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
      isFeatured: true,
      status: 'OPEN',
    },
  });

  // 9. Saved Jobs
  await prisma.savedJob.upsert({
    where: { studentId_jobId: { studentId: students[0].studentProfile.id, jobId: job3.id } },
    update: {},
    create: { studentId: students[0].studentProfile.id, jobId: job3.id },
  });

  await prisma.savedJob.upsert({
    where: { studentId_jobId: { studentId: students[0].studentProfile.id, jobId: job4.id } },
    update: {},
    create: { studentId: students[0].studentProfile.id, jobId: job4.id },
  });

  // 10. Applications
  const app1 = await prisma.jobApplication.upsert({
    where: { studentId_jobId: { studentId: students[0].studentProfile.id, jobId: job1.id } },
    update: {},
    create: {
      studentId: students[0].studentProfile.id,
      jobId: job1.id,
      resumeId: resume.id,
      status: 'INTERVIEW_SCHEDULED',
      coverNote: 'Built full-stack Next.js and Prisma apps with CI/CD pipelines.',
    },
  });

  await prisma.jobApplication.upsert({
    where: { studentId_jobId: { studentId: students[1].studentProfile.id, jobId: job3.id } },
    update: {},
    create: {
      studentId: students[1].studentProfile.id,
      jobId: job3.id,
      status: 'SHORTLISTED',
      coverNote: 'Experienced with Python, FastAPI, and ML deployment.',
    },
  });

  await prisma.jobApplication.upsert({
    where: { studentId_jobId: { studentId: students[2].studentProfile.id, jobId: job2.id } },
    update: {},
    create: {
      studentId: students[2].studentProfile.id,
      jobId: job2.id,
      status: 'UNDER_REVIEW',
    },
  });

  await prisma.jobApplication.upsert({
    where: { studentId_jobId: { studentId: students[3].studentProfile.id, jobId: job1.id } },
    update: {},
    create: {
      studentId: students[3].studentProfile.id,
      jobId: job1.id,
      status: 'SELECTED',
      feedback: 'Strong system design and React fundamentals.',
    },
  });

  // 11. Interview
  await prisma.interview.create({
    data: {
      applicationId: app1.id,
      recruiterId: rec1User.recruiterProfile.id,
      title: 'SDE-1 Technical Interview',
      roundName: 'Technical Round 1',
      scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      durationMinutes: 45,
      mode: 'ONLINE',
      meetingLink: 'https://meet.google.com/demo-sakhinex',
      notes: 'Focus on React state management, SQL indexing, and REST API design.',
      status: 'SCHEDULED',
    },
  });

  // 12. Job Report (for Admin Reports page)
  await prisma.jobReport.create({
    data: {
      jobId: job2.id,
      reporterId: students[2].id,
      reason: 'Stipend clarification needed',
      details: 'Please confirm whether the internship offers relocation assistance.',
      status: 'OPEN',
    },
  });

  // 13. Contact Inquiry (for Admin Inquiries)
  await prisma.contactInquiry.create({
    data: {
      name: 'Meera Iyer',
      email: 'meera.iyer@techcorp.example.com',
      subject: 'Campus Partnership Request',
      message: 'We would like to onboard 3 recruiters for the 2027 placement season.',
      status: 'NEW',
    },
  });

  // 14. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: students[0].id,
        title: 'Interview Scheduled',
        message: 'Your Technical Round 1 for SDE-1 at NexaCloud Systems is confirmed.',
        type: 'INTERVIEW',
        link: '/dashboard/student',
      },
      {
        userId: admin.id,
        title: 'Pending Recruiter Approval',
        message: 'Vikram Joshi from OrbitPay Solutions is awaiting approval.',
        type: 'APPROVAL',
        link: '/dashboard/admin',
      },
      {
        userId: rec1User.id,
        title: 'New Candidate Shortlisted',
        message: 'Aarav Patel has been moved to Interview Scheduled for SDE-1.',
        type: 'APPLICATION',
        link: '/dashboard/recruiter',
      },
    ],
  });

  // 15. Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: 'ADMIN',
        action: 'COMPANY_VERIFIED',
        targetType: 'Company',
        targetId: companies[0].id,
        metadata: JSON.stringify({ company: 'NexaCloud Systems' }),
      },
      {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: 'ADMIN',
        action: 'RECRUITER_APPROVED',
        targetType: 'User',
        targetId: rec1User.id,
        metadata: JSON.stringify({ recruiter: 'recruiter@nexacloud.com' }),
      },
      {
        actorId: coordUser.id,
        actorEmail: coordUser.email,
        actorRole: 'COORDINATOR',
        action: 'DRIVE_APPROVED',
        targetType: 'HiringDrive',
        targetId: drive.id,
        metadata: JSON.stringify({ title: drive.title }),
      },
    ],
  });

  console.log('Done! Every page now has demo data.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
