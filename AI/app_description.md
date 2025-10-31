# App Description
This app is a server that provide photos to an e-ink picture frame. Users can upload images to a web interface where after the server converts this image into a image that can be displayed on an e-ink screen. The picture frame uses a HTTP request to fetch the image from the server

## Backend
The backend consist of an API with the following features:
- Add, remove and update a picture frame. For each picture frame a url is created that can be used to fetch the photo linked to that picture frame
- Add, remove and update a photos. Photos can be assigned to multiple picture frames. 
- Assign a photo to a picture frame. The backend will the automatically convert the picture into a png file that can be used by the assigned picture frame. This converted image should only consist of the colors supported by the e-ink display. (e.g black and white or black, white and red) and have the right resolution for that e-ink display.
- Provide an url for each picture frame to the linked (coverted) photo.
- Persist picture frame and photo metadata in JSON files stored on disk so no external database is required.

### Picture frame model
This model should represent an actual picture frame. It contains information about the name, resolution, what colors are supported (or full color support) and a link to the photo that should be displayed on the screehn

### Photos
The backend should store the origional and converted photo in a assets folder. The converted images can then be linked to a picture frame model. For each linked picture frame a photo should have a photo specifically converted for that picture frame to match the colors and resolution. Photo and frame relationships, along with metadata, must be tracked inside JSON files (e.g., `data/photos.json`, `data/frames.json`).

### Photo conversion
Photos should be converted as shown in this example: https://learn.adafruit.com/preparing-graphics-for-e-ink-displays?view=all
This example uses ImageMagic to convert, an ImageMagic library is available here: https://www.npmjs.com/package/imagemagick. This library should be used to convert the images. 

### Framework
The backend should be programmed in nodeJS with the use of expressJS 

## Frontend
In the frontend the uses should be able to manage the picture frames and upload photos. The uses can then assign a photo to a picture frame. When a photo is assigned the backend will convert the image to the desired picture frame. When assigning a photo, the uses should be able to specify how the image is cropped for that specific resolution using the GUI. 

### Pages
The frontend consists of these pages:
- Picture frames: where the user can manages the picture frames
- Picture frame: showing a single picture frame where the user can update or delete the picture frame. In this page the user can also assign a photo to the picture frame and use an drag based gui to fit the picture inside the resolution of the frame
- Gallery: where the user can upload new photos or delte old ones. 

### Framework
The frontend should be written in React with the MUI framework. 

