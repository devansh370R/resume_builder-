// File: UserProfile.js

import React from "react";
import {
  Badge,
  Button,
  Card,
  Form,
  Container,
  Row,
  Col,
} from "react-bootstrap";

function UserProfile() {
  return (
    <>
      <Container fluid>
        <Row>
          {/* Edit Profile Form */}
          <Col md="8">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Edit Profile</Card.Title>
              </Card.Header>
              <Card.Body>
                <Form>
                  <Row>
                    <Col className="pr-1" md="5">
                      <Form.Group>
                        <Form.Label>Company (disabled)</Form.Label>
                        <Form.Control
                          defaultValue="Creative Code Inc."
                          disabled
                          placeholder="Company"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                    <Col className="px-1" md="3">
                      <Form.Group>
                        <Form.Label>Username</Form.Label>
                        <Form.Control
                          defaultValue="michael23"
                          placeholder="Username"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                    <Col className="pl-1" md="4">
                      <Form.Group>
                        <Form.Label>Email address</Form.Label>
                        <Form.Control
                          placeholder="Email"
                          type="email"
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Row>
                    <Col className="pr-1" md="6">
                      <Form.Group>
                        <Form.Label>First Name</Form.Label>
                        <Form.Control
                          defaultValue="Mike"
                          placeholder="First Name"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                    <Col className="pl-1" md="6">
                      <Form.Group>
                        <Form.Label>Last Name</Form.Label>
                        <Form.Control
                          defaultValue="Andrew"
                          placeholder="Last Name"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Row>
                    <Col md="12">
                      <Form.Group>
                        <Form.Label>Address</Form.Label>
                        <Form.Control
                          defaultValue="Bld Mihail Kogalniceanu, nr. 8 Bl 1, Sc 1, Ap 09"
                          placeholder="Home Address"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Row>
                    <Col className="pr-1" md="4">
                      <Form.Group>
                        <Form.Label>City</Form.Label>
                        <Form.Control
                          defaultValue="Mike"
                          placeholder="City"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                    <Col className="px-1" md="4">
                      <Form.Group>
                        <Form.Label>Country</Form.Label>
                        <Form.Control
                          defaultValue="Andrew"
                          placeholder="Country"
                          type="text"
                        />
                      </Form.Group>
                    </Col>
                    <Col className="pl-1" md="4">
                      <Form.Group>
                        <Form.Label>Postal Code</Form.Label>
                        <Form.Control
                          placeholder="ZIP Code"
                          type="number"
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Row>
                    <Col md="12">
                      <Form.Group>
                        <Form.Label>About Me</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={4}
                          placeholder="Here can be your description"
                          defaultValue="Lamborghini Mercy, Your chick she so thirsty, I'm in that two seat Lambo."
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Button className="btn-fill pull-right" type="submit" variant="info">
                    Update Profile
                  </Button>
                  <div className="clearfix"></div>
                </Form>
              </Card.Body>
            </Card>
          </Col>

          {/* User Card with image and social links */}
          <Col md="4">
            <Card className="card-user">
              <div className="card-image">
                <img
                  alt="Background"
                  src={require("assets/img/photo-1431578500526-4d9613015464.jpeg")}
                  style={{ objectFit: "cover", width: "100%", height: 200 }}
                />
              </div>
              <Card.Body>
                <div className="author text-center">
                  <a href="#pablo" onClick={(e) => e.preventDefault()}>
                    <img
                      alt="Avatar"
                      className="avatar border-gray rounded-circle"
                      src={require("assets/img/faces/face-3.jpg")}
                      style={{ width: 100, height: 100, objectFit: "cover" }}
                    />
                    <h5 className="title mt-2">Mike Andrew</h5>
                  </a>
                  <p className="description">michael24</p>
                </div>
                <p className="description text-center">
                  "Lamborghini Mercy
                  <br />
                  Your chick she so thirsty
                  <br />
                  I'm in that two seat Lambo"
                </p>
              </Card.Body>
              <hr />
              <div className="button-container d-flex justify-content-center gap-2 mb-3">
                <Button
                  className="btn-simple btn-icon"
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                  variant="link"
                >
                  <i className="fab fa-facebook-square fa-2x"></i>
                </Button>
                <Button
                  className="btn-simple btn-icon"
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                  variant="link"
                >
                  <i className="fab fa-twitter fa-2x"></i>
                </Button>
                <Button
                  className="btn-simple btn-icon"
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                  variant="link"
                >
                  <i className="fab fa-google-plus-square fa-2x"></i>
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
}

export default UserProfile;
