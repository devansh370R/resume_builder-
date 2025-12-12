// File: ContentManager.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Button,
  Form,
  Table,
  Tabs,
  Tab,
  Modal,
  Badge,
  InputGroup
} from "react-bootstrap";
import { getAdminSkills, getAdminInstitutions, getContentStats } from "../api";

function ContentManager() {
  const [activeTab, setActiveTab] = useState('skills');
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Real data from database
  const [skills, setSkills] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [contentStats, setContentStats] = useState({
    totalSkills: 0,
    totalInstitutions: 0,
    totalJobTitles: 0,
    totalIndustries: 0
  });

  // Derived data from resume database
  const [jobTitles, setJobTitles] = useState([]);
  const [industries, setIndustries] = useState([]);

  useEffect(() => {
    fetchContentData();
  }, []);

  const fetchContentData = async () => {
    try {
      setLoading(true);
      
      // Fetch real skills from database
      const skillsResponse = await getAdminSkills();
      const processedSkills = processSkillsData(skillsResponse.skills || []);
      setSkills(processedSkills);

      // Fetch real institutions from database  
      const institutionsResponse = await getAdminInstitutions();
      const processedInstitutions = processInstitutionsData(institutionsResponse.institutions || []);
      setInstitutions(processedInstitutions);

      // Get content statistics
      const statsResponse = await getContentStats();
      setContentStats(statsResponse.stats || {});

      // Process job titles from experiences
      const jobTitlesData = processJobTitlesData(statsResponse.jobTitles || []);
      setJobTitles(jobTitlesData);

      // Process industries from various sources
      const industriesData = processIndustriesData(statsResponse.industries || []);
      setIndustries(industriesData);

      setError(null);
    } catch (err) {
      console.error('Error fetching content data:', err);
      setError('Failed to load content data');
      
      // Set fallback data
      setSkills([]);
      setInstitutions([]);
      setJobTitles([]);
      setIndustries([]);
    } finally {
      setLoading(false);
    }
  };

  const processSkillsData = (skillsData) => {
    // Group skills by name and count usage
    const skillMap = {};
    skillsData.forEach(skill => {
      if (!skillMap[skill.name]) {
        skillMap[skill.name] = {
          name: skill.name,
          count: 0,
          totalRating: 0,
          category: categorizeSkill(skill.name)
        };
      }
      skillMap[skill.name].count++;
      skillMap[skill.name].totalRating += skill.rating || 0;
    });

    return Object.values(skillMap).map(skill => ({
      ...skill,
      averageRating: skill.count > 0 ? (skill.totalRating / skill.count).toFixed(1) : 0,
      popularity: Math.min(100, Math.round((skill.count / skillsData.length) * 100 * 10))
    })).sort((a, b) => b.count - a.count);
  };

  const processInstitutionsData = (educationData) => {
    // Group by university name
    const institutionMap = {};
    educationData.forEach(edu => {
      if (edu.universityName) {
        if (!institutionMap[edu.universityName]) {
          institutionMap[edu.universityName] = {
            name: edu.universityName,
            userCount: 0,
            degrees: new Set(),
            type: 'University',
            country: 'Unknown'
          };
        }
        institutionMap[edu.universityName].userCount++;
        if (edu.degree) {
          institutionMap[edu.universityName].degrees.add(edu.degree);
        }
      }
    });

    return Object.values(institutionMap).map(inst => ({
      ...inst,
      degrees: Array.from(inst.degrees).join(', ')
    })).sort((a, b) => b.userCount - a.userCount);
  };

  const processJobTitlesData = (experienceData) => {
    const jobMap = {};
    experienceData.forEach(exp => {
      if (exp.title) {
        if (!jobMap[exp.title]) {
          jobMap[exp.title] = {
            title: exp.title,
            count: 0,
            companies: new Set(),
            industry: categorizeJob(exp.title)
          };
        }
        jobMap[exp.title].count++;
        if (exp.companyName) {
          jobMap[exp.title].companies.add(exp.companyName);
        }
      }
    });

    return Object.values(jobMap).sort((a, b) => b.count - a.count).slice(0, 50);
  };

  const processIndustriesData = (data) => {
    // Create industries based on job titles and company data
    const industryMap = {
      'Technology': { name: 'Technology', jobCount: 0, resumeCount: 0 },
      'Healthcare': { name: 'Healthcare', jobCount: 0, resumeCount: 0 },
      'Finance': { name: 'Finance', jobCount: 0, resumeCount: 0 },
      'Education': { name: 'Education', jobCount: 0, resumeCount: 0 },
      'Marketing': { name: 'Marketing', jobCount: 0, resumeCount: 0 },
      'Other': { name: 'Other', jobCount: 0, resumeCount: 0 }
    };

    // Count based on job titles
    jobTitles.forEach(job => {
      const industry = job.industry || 'Other';
      if (industryMap[industry]) {
        industryMap[industry].jobCount += job.count;
        industryMap[industry].resumeCount += job.count;
      }
    });

    return Object.values(industryMap).filter(ind => ind.jobCount > 0);
  };

  const categorizeSkill = (skillName) => {
    const skill = skillName.toLowerCase();
    if (skill.includes('javascript') || skill.includes('python') || skill.includes('java') || skill.includes('react') || skill.includes('node')) {
      return 'Programming';
    } else if (skill.includes('design') || skill.includes('photoshop') || skill.includes('illustrator')) {
      return 'Design';
    } else if (skill.includes('manage') || skill.includes('lead') || skill.includes('project')) {
      return 'Management';
    } else if (skill.includes('marketing') || skill.includes('sales')) {
      return 'Marketing';
    }
    return 'Other';
  };

  const categorizeJob = (jobTitle) => {
    const title = jobTitle.toLowerCase();
    if (title.includes('software') || title.includes('developer') || title.includes('engineer') || title.includes('programmer')) {
      return 'Technology';
    } else if (title.includes('doctor') || title.includes('nurse') || title.includes('medical') || title.includes('health')) {
      return 'Healthcare';
    } else if (title.includes('finance') || title.includes('accountant') || title.includes('banking')) {
      return 'Finance';
    } else if (title.includes('teacher') || title.includes('professor') || title.includes('education')) {
      return 'Education';
    } else if (title.includes('marketing') || title.includes('sales') || title.includes('brand')) {
      return 'Marketing';
    }
    return 'Other';
  };

  const handleAddItem = (type) => {
    setModalType(type);
    setShowAddModal(true);
  };

  if (loading) {
    return (
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      <Row>
        <Col md="12">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">Content Management</Card.Title>
                  <p className="card-category">Manage resume content database and suggestions</p>
                </div>
                <Button variant="outline-primary" onClick={fetchContentData}>
                  <i className="fas fa-sync-alt me-1"></i>Refresh Data
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                  <Button variant="link" onClick={fetchContentData} className="ms-2">
                    Retry
                  </Button>
                </div>
              )}

              {/* Stats Row */}
              <Row className="mb-4">
                <Col md="3">
                  <div className="text-center p-3 bg-primary text-white rounded">
                    <h3>{skills.length}</h3>
                    <span>Unique Skills</span>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-success text-white rounded">
                    <h3>{jobTitles.length}</h3>
                    <span>Job Titles</span>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-info text-white rounded">
                    <h3>{industries.length}</h3>
                    <span>Industries</span>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-warning text-white rounded">
                    <h3>{institutions.length}</h3>
                    <span>Institutions</span>
                  </div>
                </Col>
              </Row>

              <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-3">
                
                {/* Skills Tab */}
                <Tab eventKey="skills" title="Skills Database">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5>Skills Database ({skills.length} unique skills)</h5>
                  </div>
                  
                  {skills.length > 0 ? (
                    <Table hover responsive>
                      <thead>
                        <tr>
                          <th>Skill Name</th>
                          <th>Category</th>
                          <th>Usage Count</th>
                          <th>Avg Rating</th>
                          <th>Popularity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {skills.slice(0, 20).map((skill, index) => (
                          <tr key={index}>
                            <td><strong>{skill.name}</strong></td>
                            <td>
                              <Badge bg="info">{skill.category}</Badge>
                            </td>
                            <td>{skill.count} users</td>
                            <td>
                              <span className="text-warning">
                                {'★'.repeat(Math.floor(skill.averageRating))} {skill.averageRating}/5
                              </span>
                            </td>
                            <td>
                              <div className="d-flex align-items-center">
                                <div className="progress me-2" style={{ width: '100px', height: '8px' }}>
                                  <div 
                                    className="progress-bar bg-success" 
                                    style={{ width: `${skill.popularity}%` }}
                                  ></div>
                                </div>
                                <small>{skill.popularity}%</small>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted">No skills data available</p>
                    </div>
                  )}
                </Tab>

                {/* Job Titles Tab */}
                <Tab eventKey="jobs" title="Job Titles">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5>Job Titles Library ({jobTitles.length} titles)</h5>
                  </div>
                  
                  {jobTitles.length > 0 ? (
                    <Table hover responsive>
                      <thead>
                        <tr>
                          <th>Job Title</th>
                          <th>Industry</th>
                          <th>Usage Count</th>
                          <th>Companies</th>
                        </tr>
                      </thead>
                      <tbody>
                        {jobTitles.slice(0, 20).map((job, index) => (
                          <tr key={index}>
                            <td><strong>{job.title}</strong></td>
                            <td>
                              <Badge bg="primary">{job.industry}</Badge>
                            </td>
                            <td>
                              <Badge bg="success">{job.count} uses</Badge>
                            </td>
                            <td>
                              <small className="text-muted">
                                {job.companies.size} companies
                              </small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted">No job titles data available</p>
                    </div>
                  )}
                </Tab>

                {/* Industries Tab */}
                <Tab eventKey="industries" title="Industries">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5>Industry Categories ({industries.length} industries)</h5>
                  </div>
                  
                  <Row>
                    {industries.map((industry, index) => (
                      <Col md="6" lg="4" key={index} className="mb-3">
                        <Card className="h-100">
                          <Card.Body>
                            <h5>{industry.name}</h5>
                            <p className="text-muted">
                              <i className="fas fa-briefcase me-1"></i>
                              {industry.jobCount} job positions
                            </p>
                            <p className="text-muted">
                              <i className="fas fa-file-alt me-1"></i>
                              {industry.resumeCount} resume entries
                            </p>
                          </Card.Body>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </Tab>

                {/* Educational Institutions Tab */}
                <Tab eventKey="institutions" title="Educational Institutions">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5>Educational Institutions ({institutions.length} institutions)</h5>
                  </div>
                  
                  {institutions.length > 0 ? (
                    <Table hover responsive>
                      <thead>
                        <tr>
                          <th>Institution Name</th>
                          <th>Type</th>
                          <th>User Count</th>
                          <th>Popular Degrees</th>
                        </tr>
                      </thead>
                      <tbody>
                        {institutions.slice(0, 20).map((institution, index) => (
                          <tr key={index}>
                            <td><strong>{institution.name}</strong></td>
                            <td>
                              <Badge bg="info">{institution.type}</Badge>
                            </td>
                            <td>
                              <Badge bg="success">{institution.userCount} users</Badge>
                            </td>
                            <td>
                              <small className="text-muted">
                                {institution.degrees.substring(0, 50)}
                                {institution.degrees.length > 50 ? '...' : ''}
                              </small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted">No institutions data available</p>
                    </div>
                  )}
                </Tab>
              </Tabs>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Add Item Modal - Placeholder for future functionality */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Add New {modalType}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="alert alert-info" role="alert">
            This feature will be available in a future update. Currently showing data automatically extracted from user resumes.
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default ContentManager;
